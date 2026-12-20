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
  {
    slug: 'weight-trend-vs-daily-weight',
    title: 'Weight Trend vs Daily Weight',
    summary: 'Why one weigh-in says little, what a 7-day average shows instead, and how many readings it takes before a trend means anything.',
    updated: '2026-12-20',
    tools: ['T06'],
  },
  {
    slug: 'weigh-more-at-night',
    title: 'Why Do I Weigh More at Night?',
    summary: 'Food, drink and water move the scale through the day. What changes between morning and evening, and how to weigh so the numbers compare.',
    updated: '2026-12-20',
    tools: ['T06'],
  },
  {
    slug: 'losing-inches-not-weight',
    title: 'Losing Inches but Not Weight: What Can It Mean?',
    summary: 'When the tape moves and the scale doesn’t: what research has seen, what a tape and a scale can’t tell apart, and how to check it isn’t the tape.',
    updated: '2026-12-20',
    tools: ['T02', 'T07'],
  },
  {
    slug: 'track-body-recomposition',
    title: 'How to Track Body Recomposition Progress',
    summary: 'Recomposition hides from the scale. Which measurements still show it, why body fat scales are a weak guide, and a routine that keeps the numbers fair.',
    updated: '2026-12-20',
    tools: ['T07'],
  },
  {
    slug: 'track-body-measurements-iphone',
    title: 'How to Track Body Measurements on iPhone',
    summary: 'What the Health app can store, how to add a measurement by hand, and where an app or a CSV fits for the areas Health doesn’t cover.',
    updated: '2026-12-20',
    tools: ['T05', 'T08'],
  },
  {
    slug: 'export-apple-health-data',
    title: 'How to Export and Analyze Apple Health Data',
    summary: 'The steps to export everything from the Health app, what the ZIP contains, why it is large, and how to look at your weight and activity without uploading it.',
    updated: '2026-12-20',
    tools: ['T08'],
  },
  {
    slug: 'weight-fluctuations-before-period',
    title: 'Why Does Weight Fluctuate Around My Period?',
    summary: 'What studies have measured about weight and fluid across the cycle, how big the change usually is, and how to read the scale in that week.',
    updated: '2026-12-20',
    tools: ['T09', 'T06'],
  },
  {
    slug: 'weighing-and-menstrual-cycle',
    title: 'Tracking Weight Across Your Cycle',
    summary: 'How to log weigh-ins and period starts so cycles can be compared fairly, what cycle day means, and what a pattern can and can’t tell you.',
    updated: '2026-12-20',
    tools: ['T09'],
  },
  {
    slug: 'glp-1-progress-tracking',
    title: 'Tracking Progress Beyond the Scale on GLP-1',
    summary: 'Why weight is only part of the picture on a GLP-1 medicine, what else is worth measuring, and how to keep a simple, private record.',
    updated: '2026-12-20',
    tools: ['T10', 'T07'],
  },
];

export function guidePath(entry: GuideEntry): string {
  return `guides/${entry.slug}/`;
}
