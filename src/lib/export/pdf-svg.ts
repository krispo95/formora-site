import type { PdfPage } from './pdf';

const SVG = 'http://www.w3.org/2000/svg';
const gray = (g: number) => {
  const v = Math.round(g * 255);
  return `rgb(${v},${v},${v})`;
};

/**
 * Draws a PDF page description as SVG for the on-screen preview and for
 * printing from the browser. Helvetica is asked for first so the browser
 * lays text out with the metrics the PDF uses.
 */
export function pageToSvg(page: PdfPage, label: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${page.width} ${page.height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  const bg = document.createElementNS(SVG, 'rect');
  bg.setAttribute('width', String(page.width));
  bg.setAttribute('height', String(page.height));
  bg.setAttribute('fill', '#fff');
  svg.append(bg);
  for (const item of page.items) {
    if (item.kind === 'rect') {
      const r = document.createElementNS(SVG, 'rect');
      r.setAttribute('x', String(item.x)); r.setAttribute('y', String(item.y));
      r.setAttribute('width', String(item.w)); r.setAttribute('height', String(item.h));
      r.setAttribute('fill', gray(item.fillGray));
      svg.append(r);
    } else if (item.kind === 'line') {
      const l = document.createElementNS(SVG, 'line');
      l.setAttribute('x1', String(item.x1)); l.setAttribute('y1', String(item.y1));
      l.setAttribute('x2', String(item.x2)); l.setAttribute('y2', String(item.y2));
      l.setAttribute('stroke', gray(item.gray ?? 0));
      l.setAttribute('stroke-width', String(item.width));
      svg.append(l);
    } else if (item.kind === 'text') {
      const t = document.createElementNS(SVG, 'text');
      t.setAttribute('x', String(item.x)); t.setAttribute('y', String(item.y));
      t.setAttribute('font-size', String(item.size));
      t.setAttribute('font-family', 'Helvetica, Arial, sans-serif');
      if (item.font === 'bold') t.setAttribute('font-weight', '700');
      t.setAttribute('fill', gray(item.gray ?? 0));
      t.setAttribute('text-anchor', item.align === 'center' ? 'middle' : item.align === 'right' ? 'end' : 'start');
      t.textContent = item.text;
      svg.append(t);
    }
  }
  return svg;
}
