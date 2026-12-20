/**
 * Every outside document a page leans on for a method or a number. A page
 * cites a source by id, so a citation cannot point at something nobody
 * checked; `checked` is the date the link and the claim were last verified.
 */
export interface Source {
  id: string;
  title: string;
  publisher: string;
  year: number;
  url: string;
  /** What the site takes from it, in a line. */
  usedFor: string;
  checked: string;
}

export const SOURCES: readonly Source[] = [
  {
    id: 'who-waist-2008',
    title: 'Waist circumference and waist–hip ratio: report of a WHO expert consultation, Geneva, 8–11 December 2008',
    publisher: 'World Health Organization',
    year: 2011,
    url: 'https://www.who.int/publications/i/item/9789241501491',
    usedFor: 'The STEPS protocol: waist midway between the lowest rib and the top of the hip bone; hips at the widest part of the buttocks.',
    checked: '2026-12-20',
  },
];

export function source(id: string): Source {
  const found = SOURCES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown source ${id}`);
  return found;
}
