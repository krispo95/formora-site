/**
 * The tool registry: one entry per tool in the spec, whether or not it is
 * built. Only `live` tools get a page, a hub card and a sitemap entry —
 * a catalogue that links to "coming soon" pages is exactly the thin
 * content the site must not publish.
 */

export type ToolStatus = 'live' | 'planned' | 'blocked';

export interface ToolEntry {
  id: string;
  slug: string;
  title: string;
  /** One sentence for the hub card and the meta description. */
  summary: string;
  category: 'photos' | 'measurements' | 'trends' | 'calculators' | 'logs';
  status: ToolStatus;
}

export const TOOLS: readonly ToolEntry[] = [
  { id: 'T01', slug: 'before-after-photo-maker', title: 'Before and After Photo Maker', category: 'photos', status: 'live',
    summary: 'Put two progress photos side by side, line them up, add dates, and download one image — the photos never leave your device.' },
  { id: 'T02', slug: 'body-measurement-comparison', title: 'Body Measurement Comparison', category: 'measurements', status: 'live',
    summary: 'Enter measurements from two dates and see what changed at each site, in centimetres or inches and as a percentage.' },
  { id: 'T03', slug: 'body-measurement-guide', title: 'How to Take Body Measurements', category: 'measurements', status: 'live',
    summary: 'Where the tape goes for the neck, chest, waist, hips, arms and legs, how to stand, and the mistakes that spoil the number.' },
  { id: 'T04', slug: 'body-measurement-chart', title: 'Printable Body Measurement Chart', category: 'measurements', status: 'live',
    summary: 'Make a blank chart with the areas, units and number of weeks you want, and download it as a PDF or print it. No sign-up.' },
  { id: 'T05', slug: 'body-measurement-tracker', title: 'Body Measurement Tracker', category: 'measurements', status: 'live',
    summary: 'Keep a history of your measurements, see each area on a chart, compare any two dates, and import or export CSV — no account.' },
  { id: 'T06', slug: 'weight-trend-calculator', title: 'Weight Trend Calculator', category: 'trends', status: 'live',
    summary: 'See the 7-day average under your daily weigh-ins, with 14- and 30-day views, monthly numbers and gaps left as gaps — in kg or lb.' },
  { id: 'T07', slug: 'body-progress-analyzer', title: 'Body Progress Analyzer', category: 'trends', status: 'live',
    summary: 'Put weight next to your waist and other measurements and see what moved together and what didn’t, with the numbers behind every line.' },
  { id: 'T08', slug: 'apple-health-data-analyzer', title: 'Apple Health Data Analyzer', category: 'trends', status: 'live',
    summary: 'Open the Health app’s export in your browser and see weight, waist, steps and workouts over time. Only those are read; nothing is uploaded.' },
  { id: 'T09', slug: 'period-weight-tracker', title: 'Weight and Cycle Pattern Tracker', category: 'logs', status: 'live',
    summary: 'Line up your weigh-ins by cycle day and see cycles side by side — from the dates you record, with no predictions and nothing uploaded.' },
  { id: 'T10', slug: 'glp-1-injection-tracker', title: 'GLP-1 Injection Log', category: 'logs', status: 'live',
    summary: 'A private log of the injections you take — date, dose and unit as you enter them, site and a note — to print or save as CSV. No dosing advice.' },
  { id: 'T11', slug: 'waist-to-hip-ratio-calculator', title: 'Waist-to-Hip Ratio Calculator', category: 'calculators', status: 'live',
    summary: 'Your waist divided by your hips, measured the WHO way, with the working shown and the commonly cited values explained.' },
  { id: 'T12', slug: 'waist-to-height-ratio-calculator', title: 'Waist-to-Height Ratio Calculator', category: 'calculators', status: 'live',
    summary: 'Your waist divided by your height, with the bands NICE uses for adults. Works in cm or inches; nothing is stored.' },
  { id: 'T13', slug: 'body-fat-calculator', title: 'Body Fat Estimate Calculator', category: 'calculators', status: 'live',
    summary: 'Estimate body fat from a tape measure with the US Navy equations — with the formula, its typical error and its limits shown.' },
  { id: 'T14', slug: 'bmi-calculator', title: 'BMI Calculator', category: 'calculators', status: 'live',
    summary: 'Adult BMI from weight and height, with the formula, WHO classes, NICE’s lower thresholds where they apply, and no goal weights.' },
  { id: 'T15', slug: 'progress-card-maker', title: 'Body Progress Card Maker', category: 'photos', status: 'live',
    summary: 'Make a clean image of a month’s numbers — weight, measurements, steps, workouts and a note — without any photos.' },
];

export function tool(id: string): ToolEntry {
  const found = TOOLS.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown tool ${id}`);
  return found;
}

export const liveTools = (): ToolEntry[] => TOOLS.filter((t) => t.status === 'live');

export function toolPath(entry: ToolEntry): string {
  return `tools/${entry.slug}/`;
}
