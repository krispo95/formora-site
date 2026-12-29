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
    summary: 'How to keep lighting, camera position and pose consistent so progress photos taken months apart give more reliable comparisons.',
    updated: '2026-12-29',
    tools: ['T01'],
  },
  {
    slug: 'compare-progress-pictures',
    title: 'How to Compare Progress Pictures',
    summary: 'How to choose and line up two progress photos, view them at the same size, and what photos alone cannot show.',
    updated: '2026-12-29',
    tools: ['T01'],
  },
  {
    slug: 'measure-your-waist',
    title: 'How to Measure Your Waist Consistently',
    summary: 'How to choose a waist landmark, keep the tape level and read it on a relaxed breath out, so your waist measurements are comparable over time.',
    updated: '2026-12-29',
    tools: ['T03'],
  },
  {
    slug: 'how-often-take-body-measurements',
    title: 'How Often to Take Body Measurements',
    summary: 'Why daily tape measurements mostly reflect short-term variation, why many people measure every two to four weeks, and how to keep measuring days comparable.',
    updated: '2026-12-29',
    tools: ['T04', 'T05'],
  },
  {
    slug: 'printable-body-measurement-chart',
    title: 'How to Use a Printable Measurement Chart',
    summary: 'Which columns to print, whether to fill the dates in advance, where to keep the sheet, and how to get the numbers off paper when you want a chart.',
    updated: '2026-12-29',
    tools: ['T04'],
  },
  {
    slug: 'weight-trend-vs-daily-weight',
    title: 'Weight Trend vs Daily Weight',
    summary: 'Why a single weigh-in includes short-term changes, what a 7-day moving average shows, and how many readings it needs to be useful.',
    updated: '2026-12-29',
    tools: ['T06'],
  },
  {
    slug: 'weigh-more-at-night',
    title: 'Why Do I Weigh More at Night?',
    summary: 'Food, drinks and fluid shifts change your weight through the day. What differs between morning and evening, and how to weigh for consistent readings.',
    updated: '2026-12-29',
    tools: ['T06'],
  },
  {
    slug: 'losing-inches-not-weight',
    title: 'Losing Inches but Not Weight: What Can It Mean?',
    summary: 'Possible reasons your measurements can change while your weight stays stable, and the limitations of home measurements.',
    updated: '2026-12-29',
    tools: ['T02', 'T07'],
  },
  {
    slug: 'track-body-recomposition',
    title: 'How to Track Body Recomposition Progress',
    summary: 'Which measurements can help you track body composition changes, why body fat scales are a rough guide, and what home measurements cannot establish.',
    updated: '2026-12-29',
    tools: ['T07'],
  },
  {
    slug: 'track-body-measurements-iphone',
    title: 'How to Track Body Measurements on iPhone',
    summary: 'What the Health app can store, how to add a measurement by hand, and where an app or a CSV fits for the areas Health doesn’t cover.',
    updated: '2026-12-29',
    tools: ['T05', 'T08'],
  },
  {
    slug: 'export-apple-health-data',
    title: 'How to Export and Analyze Apple Health Data',
    summary: 'How to export your Apple Health data, what the ZIP file contains, why it is large, and how to look at your weight and activity without uploading it.',
    updated: '2026-12-29',
    tools: ['T08'],
  },
  {
    slug: 'weight-fluctuations-before-period',
    title: 'Why Does Weight Fluctuate Around My Period?',
    summary: 'What studies have measured about weight and fluid across the menstrual cycle, how large the change was, and how to interpret your weight that week.',
    updated: '2026-12-29',
    tools: ['T09', 'T06'],
  },
  {
    slug: 'weighing-and-menstrual-cycle',
    title: 'Tracking Weight Across Your Cycle',
    summary: 'How to record weigh-ins and period start dates so cycles are easier to compare, what cycle day means, and the limits of what a pattern shows.',
    updated: '2026-12-29',
    tools: ['T09'],
  },
  {
    slug: 'glp-1-progress-tracking',
    title: 'Tracking Progress Beyond the Scale on GLP-1',
    summary: 'Why weight shows only part of the change on a GLP-1 or related medicine, what else you can measure, and how to keep a simple, private record.',
    updated: '2026-12-29',
    tools: ['T10', 'T07'],
  },
];

export function guidePath(entry: GuideEntry): string {
  return `guides/${entry.slug}/`;
}
