/**
 * Guides that exist. A guide is listed here only once it is written and
 * the tool it leads to is live.
 */
export interface GuideEntry {
  slug: string;
  title: string;
  summary: string;
  /** ISO date of the last change that altered what the guide says. */
  updated: string;
  tools: string[];
}

export const GUIDES: readonly GuideEntry[] = [
  {
    slug: 'take-progress-photos',
    title: 'How to Take Consistent Progress Photos',
    summary: 'Light, distance, pose and timing: the few things to keep the same so two photos months apart can be compared at all.',
    updated: '2026-12-20',
    tools: ['T01'],
  },
  {
    slug: 'compare-progress-pictures',
    title: 'How to Compare Progress Pictures',
    summary: 'How to line two photos up, what a fair comparison needs, and what a photo can and cannot tell you.',
    updated: '2026-12-20',
    tools: ['T01'],
  },
];

export function guidePath(entry: GuideEntry): string {
  return `guides/${entry.slug}/`;
}
