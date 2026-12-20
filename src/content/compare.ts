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
    measurements: 'Neck, shoulders, chest, waist, abdomen, hips; biceps, forearms, thighs and calves left and right; custom measurements',
    photos: 'Yes — ghost overlay of the last photo, grid, level, timer, front/side/back, side-by-side comparison, face blur',
    trend: 'Weight trend, new lows, pace and links between measurements; goal progress. No weight projection stated',
    bodyFat: 'Yes (Pro), estimated from measurements',
    health: 'Reads and writes weight, waist and body fat',
    cycle: 'Cycle phases on charts, from Apple Health or entered by hand',
    glp1: 'Dose log, estimated active level, dose bands on the weight chart, reminders',
    account: 'No account; data on the device and in your own iCloud',
    privacy: 'Data not linked to you (purchases, usage, diagnostics); no tracking',
    platforms: 'iPhone (iOS 17.6 or later); runs on Apple silicon Macs',
    price: 'Free; Pro $7.99/month or $49.99/year',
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
    intro: 'Both apps are built around body measurements you take with a tape and enter by hand. They differ in what sits around those numbers — photos, cycle and medication context — and in how recently they were updated.',
    whoFor: {
      other: 'Remeasure suits someone who mainly wants a very long list of measurement areas with a target for each, built-in ratio calculators, and an iPad version — and is fine with ads or a one-time purchase to remove them.',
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
    intro: 'Happy Scale is a weight app built around a smoothed trend and projections of when you will reach a goal. Formora is built around body measurements and photos, with weight alongside. They overlap on weight and not much else.',
    whoFor: {
      other: 'Happy Scale suits someone who tracks weight only and wants a smoothed trend with projections toward a goal, on iPhone and iPad, at a low price with a lifetime option.',
      formora: 'Formora suits someone who wants to see change beyond the scale — tape measurements, aligned photos, cycle or GLP-1 context — on an iPhone, without an account.',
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
    intro: 'MeThreeSixty estimates body measurements and body fat from a camera scan that builds a 3D avatar. Formora works from measurements you take with a tape, and from your photos. Both keep a GLP-1 log.',
    whoFor: {
      other: 'MeThreeSixty suits someone who would rather scan with the camera than use a tape, wants a 3D avatar with estimated measurements and body composition, and is fine signing in with Apple or Google.',
      formora: 'Formora suits someone who prefers their own tape measurements and photos, wants cycle context or a GLP-1 dose history beside them, and wants no account and no tracking.',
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
