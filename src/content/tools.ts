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
    summary: 'Create a side-by-side progress photo comparison. Adjust the alignment, add dates or labels, then download one image. Your photos stay on your device.' },
  { id: 'T02', slug: 'body-measurement-comparison', title: 'Body Measurement Comparison', category: 'measurements', status: 'live',
    summary: 'Enter measurements from two dates and see the change in each measurement area, in centimeters or inches and as a percentage.' },
  { id: 'T03', slug: 'body-measurement-guide', title: 'How to Take Body Measurements', category: 'measurements', status: 'live',
    summary: 'Illustrated instructions for measuring your neck, chest, waist, hips, arms and legs consistently.' },
  { id: 'T04', slug: 'body-measurement-chart', title: 'Printable Body Measurement Chart', category: 'measurements', status: 'live',
    summary: 'Choose measurement areas, units and the number of rows, then print the chart or download it as a PDF. No sign-up.' },
  { id: 'T05', slug: 'body-measurement-tracker', title: 'Body Measurement Tracker', category: 'measurements', status: 'live',
    summary: 'Keep a history of your measurements, chart each area, compare any two dates, and import or export CSV. No account needed.' },
  { id: 'T06', slug: 'weight-trend-calculator', title: 'Weight Trend Calculator', category: 'trends', status: 'live',
    summary: 'View your daily weight and 7-day moving average, with 14- and 30-day averages, monthly summaries and missing days clearly marked. In kg or lb.' },
  { id: 'T07', slug: 'body-progress-analyzer', title: 'Body Progress Analyzer', category: 'trends', status: 'live',
    summary: 'Compare weight and body measurements over time, with clear explanations of the observed changes and the underlying data.' },
  { id: 'T08', slug: 'apple-health-data-analyzer', title: 'Apple Health Data Analyzer', category: 'trends', status: 'live',
    summary: 'Open your Apple Health export in your browser. The tool reads five record types (weight, waist, body fat, steps and workouts) and uploads nothing.' },
  { id: 'T09', slug: 'period-weight-tracker', title: 'Weight and Cycle Pattern Tracker', category: 'logs', status: 'live',
    summary: 'Line up your weight entries by cycle day and compare cycles side by side, using the dates you record. No predictions, and nothing is uploaded.' },
  { id: 'T10', slug: 'glp-1-injection-tracker', title: 'GLP-1 Injection Log', category: 'logs', status: 'live',
    summary: 'Log your injections with the date, dose and unit as you enter them, injection site and a note. Print or save a CSV; saving on this device is optional. No dosing advice.' },
  { id: 'T11', slug: 'waist-to-hip-ratio-calculator', title: 'Waist-to-Hip Ratio Calculator', category: 'calculators', status: 'live',
    summary: 'Calculate your waist-to-hip ratio using the WHO measurement protocol and see how the result is calculated.' },
  { id: 'T12', slug: 'waist-to-height-ratio-calculator', title: 'Waist-to-Height Ratio Calculator', category: 'calculators', status: 'live',
    summary: 'Calculate your waist-to-height ratio and view the reference ranges NICE uses for adults. Works in cm or inches; nothing is stored.' },
  { id: 'T13', slug: 'body-fat-calculator', title: 'Body Fat Estimate Calculator', category: 'calculators', status: 'live',
    summary: 'Estimate body fat from tape measurements with the US Navy equations. The formula, its typical error and its limitations are shown.' },
  { id: 'T14', slug: 'bmi-calculator', title: 'BMI Calculator', category: 'calculators', status: 'live',
    summary: 'Adult BMI from weight and height, with the formula, WHO adult BMI categories, NICE’s lower thresholds where they apply, and no goal weights.' },
  { id: 'T15', slug: 'progress-card-maker', title: 'Body Progress Card Maker', category: 'photos', status: 'live',
    summary: 'Make a clean image of your numbers for a month or any dates you choose: weight, measurements, steps, workouts and a note. No photos needed.' },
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
