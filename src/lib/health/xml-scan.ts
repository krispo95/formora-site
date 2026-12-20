/**
 * A streaming scanner for the subset of XML that Apple Health writes. It
 * reports start tags and nothing else, never builds a document, never
 * resolves an entity other than the five XML predefines and character
 * references, and never reads a DTD for anything but to skip it — so an
 * external entity has nothing to point at. A file that declares entities
 * at all is refused: Health exports have none.
 */

export class XmlError extends Error {
  constructor(readonly code: 'malformed' | 'entity' | 'too_deep' | 'truncated', message: string) {
    super(message);
  }
}

export const MAX_DEPTH = 32;
/** One tag longer than this is not a Health record. */
const MAX_TAG = 64 * 1024;
/** A DTD larger than this is not the small internal subset Health exports carry. */
const MAX_DOCTYPE = 1024 * 1024;

/**
 * A start tag, as a window onto the scanner's buffer. The scanner reuses
 * one of these for every tag and copies nothing out unless asked: a Health
 * export has millions of tags, and slicing each into its own string made
 * the parser's memory peak several times what it keeps.
 */
export class TagView {
  buf = '';
  start = 0;
  end = 0;
  nameEnd = 0;

  is(name: string): boolean {
    return this.nameEnd - this.start - 1 === name.length && this.buf.startsWith(name, this.start + 1);
  }

  /** The element name, copied out. Only for the rare tag that needs it. */
  name(): string {
    return this.buf.slice(this.start + 1, this.nameEnd);
  }

  /**
   * One attribute's value, or null. `needle` is the attribute name followed
   * by `=` (`'type='`), passed as a constant so the hot path allocates
   * nothing until a value is actually read.
   */
  attr(needle: string): string | null {
    const { buf, end } = this;
    let from = this.nameEnd;
    for (;;) {
      const at = buf.indexOf(needle, from);
      if (at < 0 || at >= end) return null;
      const before = buf.charCodeAt(at - 1);
      // A whole attribute name: `type=` but not `workoutActivityType=`.
      if (before === 32 || before === 9 || before === 10 || before === 13) {
        const q = buf.charCodeAt(at + needle.length);
        if (q !== 34 && q !== 39) return null;
        const close = buf.indexOf(q === 34 ? '"' : "'", at + needle.length + 1);
        if (close < 0 || close > end) return null;
        return decode(buf.slice(at + needle.length + 1, close));
      }
      from = at + needle.length;
    }
  }
}

export type TagHandler = (tag: TagView) => void;

export class XmlScanner {
  private buffer = '';
  private stack: string[] = [];
  private seenRoot = false;
  private readonly view = new TagView();

  constructor(private readonly onTag: TagHandler) {}

  push(chunk: string): void {
    this.buffer += chunk;
    let i = 0;
    const buf = this.buffer;
    for (;;) {
      const lt = buf.indexOf('<', i);
      if (lt < 0) { i = buf.length; break; }
      const next = buf.charCodeAt(lt + 1);
      if (Number.isNaN(next)) { i = lt; break; }

      if (next === 33 /* ! */) {
        if (buf.startsWith('<!--', lt)) {
          const end = buf.indexOf('-->', lt + 4);
          if (end < 0) { i = lt; break; }
          i = end + 3;
          continue;
        }
        if (buf.startsWith('<![CDATA[', lt)) {
          const end = buf.indexOf(']]>', lt + 9);
          if (end < 0) { i = lt; break; }
          i = end + 3;
          continue;
        }
        if (buf.startsWith('<!DOCTYPE', lt)) {
          const end = doctypeEnd(buf, lt);
          if (end < 0) {
            if (buf.length - lt > MAX_DOCTYPE) throw new XmlError('malformed', 'The file’s document type declaration never ends.');
            i = lt; break;
          }
          if (/<!ENTITY/i.test(buf.slice(lt, end))) throw new XmlError('entity', 'The file declares XML entities. Health exports never do, so it was not read.');
          i = end + 1;
          continue;
        }
        if (buf.length - lt < 9) { i = lt; break; }
        throw new XmlError('malformed', 'The file has a declaration this reader does not accept.');
      }

      if (next === 63 /* ? */) {
        const end = buf.indexOf('?>', lt + 2);
        if (end < 0) { i = lt; break; }
        i = end + 2;
        continue;
      }

      const end = tagEnd(buf, lt);
      if (end < 0) {
        if (buf.length - lt > MAX_TAG) throw new XmlError('malformed', 'The file has a tag that never closes.');
        i = lt; break;
      }

      if (next === 47 /* / */) {
        const open = this.stack.pop() ?? '';
        if (!buf.startsWith(open, lt + 2) || buf.slice(lt + 2 + open.length, end).trim() !== '' || open === '') {
          throw new XmlError('malformed', `The file closes <${buf.slice(lt + 2, Math.min(end, lt + 42)).trim()}> where <${open.slice(0, 40)}> was open.`);
        }
        i = end + 1;
        continue;
      }

      const nameEnd = nameEndAt(buf, lt + 1, end);
      const first = next | 32;
      if (nameEnd === lt + 1 || !((first >= 97 && first <= 122) || next === 95)) throw new XmlError('malformed', 'The file stops being valid XML partway through.');
      if (this.stack.length === 0 && this.seenRoot) throw new XmlError('malformed', 'The file has content after its last element.');
      this.seenRoot = true;
      const selfClosing = buf.charCodeAt(end - 1) === 47;
      const view = this.view;
      view.buf = buf; view.start = lt; view.end = end; view.nameEnd = nameEnd;
      this.onTag(view);
      if (!selfClosing) {
        this.stack.push(buf.slice(lt + 1, nameEnd));
        if (this.stack.length > MAX_DEPTH) throw new XmlError('too_deep', 'The file nests elements deeper than a Health export does.');
      }
      i = end + 1;
    }
    this.buffer = buf.slice(i);
  }

  end(): void {
    if (this.buffer.trim() !== '' || this.stack.length > 0 || !this.seenRoot) {
      throw new XmlError('truncated', 'The file ends in the middle — it may have been cut short while copying or downloading.');
    }
  }
}

/** Index of the `>` that ends the tag starting at `lt`, skipping `>` inside quoted values; −1 if not in the buffer yet. */
function tagEnd(buf: string, lt: number): number {
  let quote = 0;
  for (let i = lt + 1; i < buf.length; i++) {
    const c = buf.charCodeAt(i);
    if (quote) { if (c === quote) quote = 0; }
    else if (c === 34 || c === 39) quote = c;
    else if (c === 62) return i;
    else if (c === 60) throw new XmlError('malformed', 'The file stops being valid XML partway through.');
  }
  return -1;
}

function nameEndAt(buf: string, from: number, end: number): number {
  for (let i = from; i < end; i++) {
    const c = buf.charCodeAt(i);
    if (c === 32 || c === 9 || c === 10 || c === 13 || c === 47) return i;
  }
  return end;
}

/** The `>` closing a DOCTYPE, past its internal subset, quotes and comments. */
function doctypeEnd(buf: string, lt: number): number {
  let depth = 0;
  let quote = 0;
  for (let i = lt + 9; i < buf.length; i++) {
    const c = buf.charCodeAt(i);
    if (quote) { if (c === quote) quote = 0; continue; }
    if (c === 34 || c === 39) quote = c;
    else if (c === 60 && buf.startsWith('<!--', i)) {
      const end = buf.indexOf('-->', i + 4);
      if (end < 0) return -1;
      i = end + 2;
    } else if (c === 91) depth++;
    else if (c === 93) depth--;
    else if (c === 62 && depth === 0) return i;
  }
  return -1;
}

const PREDEFINED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(value: string): string {
  if (!value.includes('&')) return value;
  return value.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-z]{2,4});/g, (whole, ref: string) => {
    if (ref[0] === '#') {
      const code = ref[1] === 'x' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return PREDEFINED[ref] ?? whole;
  });
}

/** One attribute from a whole tag string — for tests and one-off reads. */
export function attr(tag: string, name: string): string | null {
  const view = new TagView();
  view.buf = tag;
  view.start = 0;
  view.end = tag.length - 1;
  view.nameEnd = nameEndAt(tag, 1, view.end);
  return view.attr(`${name}=`);
}
