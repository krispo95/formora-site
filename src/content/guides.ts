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
  {
    slug: 'measure-your-waist',
    title: 'How to Measure Your Waist Consistently',
    summary: 'Pick one landmark, find it the same way every time, and read the tape on a relaxed breath out — the few rules that make waist numbers comparable.',
    updated: '2026-12-20',
    tools: ['T03'],
  },
  {
    slug: 'how-often-take-body-measurements',
    title: 'How Often to Take Body Measurements',
    summary: 'Why measuring every day mostly records noise, why every two to four weeks works for most people, and how to keep the dates comparable.',
    updated: '2026-12-20',
    tools: ['T04', 'T05'],
  },
  {
    slug: 'printable-body-measurement-chart',
    title: 'How to Use a Printable Measurement Chart',
    summary: 'Which columns to print, whether to fill the dates in advance, where to keep the sheet, and how to get the numbers off paper when you want a chart.',
    updated: '2026-12-20',
    tools: ['T04'],
  },
];

export function guidePath(entry: GuideEntry): string {
  return `guides/${entry.slug}/`;
}
