/**
 * Facts for the comparison pages, each from the app's US App Store listing
 * or its developer's own site, checked on the date below. Where neither
 * says, the cell says "Not stated" — never a guess, and never "no".
 * Formora's own rows also draw on the app itself.
 */

export const CHECKED = '2026-12-20';

export type Criterion =
  | 'platforms' | 'price' | 'approach' | 'measurements' | 'photos' | 'trend' | 'bodyFat'
  | 'health' | 'cycle' | 'glp1' | 'account' | 'privacy' | 'updated' | 'ratings';

export const CRITERIA: { id: Criterion; label: string }[] = [
  { id: 'approach', label: 'How the body is tracked' },
  { id: 'measurements', label: 'Body measurements' },
  { id: 'photos', label: 'Progress photos' },
  { id: 'trend', label: 'Weight trend and projections' },
  { id: 'bodyFat', label: 'Body fat' },
  { id: 'health', label: 'Apple Health' },
  { id: 'cycle', label: 'Menstrual cycle context' },
  { id: 'glp1', label: 'GLP-1 / medication log' },
  { id: 'account', label: 'Account' },
  { id: 'privacy', label: 'App Store privacy label' },
  { id: 'platforms', label: 'Platforms' },
  { id: 'price', label: 'Price (US App Store)' },
  { id: 'updated', label: 'Last update seen' },
  { id: 'ratings', label: 'US App Store ratings' },
];

export interface AppFacts {
  name: string;
  developer: string;
  store: string;
  site: string | null;
  facts: Record<Criterion, string>;
}

const NS = 'Not stated';

export const FORMORA: AppFacts = {
  name: 'Formora: Body Tracker',
  developer: 'Kristina Stupnikova',
  store: 'https://apps.apple.com/us/app/formora-body-tracker/id6781046163',
  site: null,
  facts: {
    approach: 'Tape measurements and weight entered by hand, plus progress photos',
    measurements: 'Weight and 15 built-in areas: neck, shoulders, chest, underbust, waist, abdomen, hips; biceps, forearms, thighs and calves left and right; plus custom measurements',
    photos: 'Yes. Overlay of the previous photo, pose outline, grid, level, timer; front/side/back angles; side-by-side comparison (slider comparison is Pro); optional face pixelation on the before/after share card',
    trend: 'Weight trend with insights such as new lows or highs, plateaus and slowdowns; goal progress with an estimated time to reach the goal from the trend; correlations between measurements (Pro)',
    bodyFat: 'Yes (Pro), calculated by the app, along with waist-to-hip ratio and lean mass',
    health: 'Optional, off by default. Reads weight, waist, height, date of birth and sex, plus menstrual flow if cycle tracking is on. Writes weight, waist, height, body fat % and lean mass. Optional read-only import of workouts, steps and other activity',
    cycle: 'Optional, off by default. Estimated cycle phases from Apple Health menstrual flow or a cycle day entered by hand; cycle analysis is Pro',
    glp1: 'Free dose log with next-dose date for semaglutide (Ozempic, Wegovy; Rybelsus tablet), tirzepatide (Mounjaro, Zepbound), liraglutide (Saxenda, Victoza), dulaglutide (Trulicity) or another medication. Pro: estimated amount still working (not a blood level), adherence, dose layer on charts, PDF',
    account: 'No account; data stays on the iPhone, with an encrypted backup in your own iCloud Drive (on by default)',
    privacy: 'Data not linked to you (purchases, usage, diagnostics); no tracking',
    platforms: 'iPhone only (iOS 17.6 or later)',
    price: 'Free, with an optional Pro subscription (current prices in the App Store). Free: 5 measurement types at a time, the last 90 days of history, side-by-side photos, the medication log. Pro adds full history, body fat and ratios, cycle and medication analysis, CSV and PDF export',
    updated: 'Version 3.0',
    ratings: 'Too few ratings to show a score yet',
  },
};

export interface Comparison {
  slug: string;
  other: AppFacts;
  intro: string;
  /** Short, factual: what each is built around. */
  whoFor: { formora: string; other: string };
}

export const COMPARISONS: Comparison[] = [
  {
    slug: 'formora-vs-remeasure',
    intro: 'Both apps support body measurements you take with a tape and enter by hand. Formora also brings progress photos, cycle tracking and medication records together; Remeasure lists a wider range of standard measurement areas, each with its own target.',
    whoFor: {
      other: 'Remeasure suits someone who mainly wants a long list of measurement areas with a target for each, built-in ratio calculators and an iPad version, and is fine with ads or a one-time purchase to remove them.',
      formora: 'Formora suits someone who wants measurements together with aligned progress photos, weight, cycle phases or a GLP-1 dose history on an iPhone, without an account.',
    },
    other: {
      name: 'Remeasure Body',
      developer: 'Evoque Limited',
      store: 'https://apps.apple.com/us/app/remeasure-body/id1295694892',
      site: 'https://remeasure.app',
      facts: {
        approach: 'Tape measurements entered by hand, on a body silhouette',
        measurements: '28 standard areas plus 12 custom, each with its own target',
        photos: NS,
        trend: 'Graphs and progress tables; no projection stated',
        bodyFat: 'Body fat % calculator (also BMI, body frame, waist-to-height, waist-to-hip)',
        health: 'Paid upgrade only; direction not stated',
        cycle: NS,
        glp1: NS,
        account: NS,
        privacy: 'Data used to track you: identifiers, usage data',
        platforms: 'iPhone, iPad, iPod touch (iOS 13.1 or later), Apple silicon Mac, Vision Pro',
        price: 'Free with ads; one-time ad removal $2.99–$3.99',
        updated: 'Version 1.18, March 29, 2021',
        ratings: '4.5 from about 1,400 ratings',
      },
    },
  },
  {
    slug: 'formora-vs-happy-scale',
    intro: 'Happy Scale focuses on weight: a smoothed trend, projections of when you will reach a goal, and milestone goals. Formora combines weight tracking with body measurements and progress photos.',
    whoFor: {
      other: 'Happy Scale suits someone who mainly tracks weight and wants a smoothed trend with projections and milestones toward a goal, on iPhone and iPad, with a subscription or a lifetime purchase.',
      formora: 'Formora suits someone who wants to track more than weight: tape measurements, aligned photos, cycle or GLP-1 context, on an iPhone and without an account.',
    },
    other: {
      name: 'Happy Scale',
      developer: 'Front Pocket Software LLC',
      store: 'https://apps.apple.com/us/app/happy-scale/id532430574',
      site: 'https://happyscale.com',
      facts: {
        approach: 'Weight only',
        measurements: NS,
        photos: NS,
        trend: 'Smoothed trend and moving average; projections of future weight and weeks to goal; milestone goals',
        bodyFat: NS,
        health: 'Optional; reads and writes weight',
        cycle: NS,
        glp1: NS,
        account: NS,
        privacy: 'Data not linked to you (purchases, user content, identifiers, usage, diagnostics); no tracking',
        platforms: 'iPhone and iPad (iOS 16 or later), Apple silicon Mac',
        price: 'Free; Deluxe $1.99/month or $11.99/year, lifetime $39.99',
        updated: 'Version 2026.10, December 2026',
        ratings: '4.9 from about 58,000 ratings',
      },
    },
  },
  {
    slug: 'formora-vs-methreesixty',
    intro: 'MeThreeSixty uses a camera scan to estimate body measurements and body fat and to build a 3D avatar. Formora tracks measurements you take with a tape, and your photos, over time. Both keep a GLP-1 log.',
    whoFor: {
      other: 'MeThreeSixty suits someone who would rather scan with the camera than use a tape, wants a 3D avatar with estimated measurements and body composition, and is fine signing in with Apple or Google.',
      formora: 'Formora suits someone who prefers their own tape measurements and photos, wants cycle context or a GLP-1 dose history beside them, and wants no account and no ad tracking.',
    },
    other: {
      name: 'MeThreeSixty: 3D Body Scanner',
      developer: 'Size Stream LLC',
      store: 'https://apps.apple.com/us/app/methreesixty-3d-body-scan-bmi/id1472541261',
      site: 'https://www.methreesixty.com',
      facts: {
        approach: '3D avatar estimated from two camera photos (front and side)',
        measurements: '“16+” measurements from the scan, including waist, hips, chest, arms',
        photos: 'Side-by-side scan comparison; photos not uploaded to the cloud (per the listing)',
        trend: 'Weight trends and goals; “FutureMe” preview image',
        bodyFat: 'Body fat %, lean mass and BMI; more with Premium',
        health: 'Sync stated; direction not stated',
        cycle: NS,
        glp1: 'GLP-1 log: medication, dose, injection site, notes',
        account: 'Sign in with Apple or Google',
        privacy: 'Data used to track you: identifiers, usage data; data linked to you includes contact info',
        platforms: 'iPhone (iOS 16.6 or later); Android per the developer’s site',
        price: 'Free with ads; Premium from $4.99/month, annual plans listed at $19.99–$39.99',
        updated: 'Version 6.1.0',
        ratings: '4.7 from about 18,000 ratings',
      },
    },
  },
];
