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
  {
    id: 'apple-share-health-data',
    title: 'Share your data in Health on iPhone (iPhone User Guide)',
    publisher: 'Apple',
    year: 2026,
    url: 'https://support.apple.com/guide/iphone/share-your-health-data-iph5ede58c3d/ios',
    usedFor: 'Exporting: Health → Summary or Browse → your picture or initials → Export All Health Data → choose how to share.',
    checked: '2026-12-20',
  },
  {
    id: 'apple-intro-health-data',
    title: 'Intro to Health data on iPhone (iPhone User Guide)',
    publisher: 'Apple',
    year: 2026,
    url: 'https://support.apple.com/guide/iphone/intro-to-health-data-iphbb8259c61/ios',
    usedFor: 'Body measurements can be entered by hand: Browse → a category → the data type → Add Data.',
    checked: '2026-12-20',
  },
  {
    id: 'apple-hk-body-measurements',
    title: 'HKQuantityTypeIdentifier — Body measurements',
    publisher: 'Apple Developer Documentation',
    year: 2026,
    url: 'https://developer.apple.com/documentation/healthkit/hkquantitytypeidentifier',
    usedFor: 'The body measurement types Health stores: height, body mass, BMI, lean body mass, body fat percentage, waist circumference.',
    checked: '2026-12-20',
  },
  {
    id: 'nhs-tayside-weight',
    title: 'Understanding your weight',
    publisher: 'NHS Tayside Adult Weight Management Service',
    year: 2014,
    url: 'http://www.nhstayside.scot.nhs.uk/OurServicesA-Z/NutritionandDieteticService/PROD_361740/index.htm',
    usedFor: 'Weight varies through the day; weigh at the same time in the same circumstances, best first thing in the morning after the toilet; look for change over several weeks.',
    checked: '2026-12-20',
  },
  {
    id: 'nhs-record-weight',
    title: 'How to record your weight',
    publisher: 'NHS England, Digital Weight Management Programme',
    year: 2021,
    url: 'https://www.england.nhs.uk/wp-content/uploads/2021/06/PRN00916-how-to-record-your-weight.pdf',
    usedFor: 'Weigh at the same time of day, preferably the morning, on the same scales in the same place, in similar clothing.',
    checked: '2026-12-20',
  },
  {
    id: 'cheuvront-2004',
    title: 'Daily body mass variability and stability in active men undergoing exercise-heat stress (Cheuvront SN et al., Int J Sport Nutr Exerc Metab)',
    publisher: 'Human Kinetics',
    year: 2004,
    url: 'https://doi.org/10.1123/ijsnem.14.5.532',
    usedFor: 'First-morning body mass varied by about 0.5 kg from day to day; three consecutive mornings gave a stable baseline (65 active men).',
    checked: '2026-12-20',
  },
  {
    id: 'kreitzman-1992',
    title: 'Glycogen storage: illusions of easy weight loss, excessive weight regain, and distortions in estimates of body composition (Kreitzman SN et al., Am J Clin Nutr)',
    publisher: 'American Society for Nutrition',
    year: 1992,
    url: 'https://doi.org/10.1093/ajcn/56.1.292s',
    usedFor: 'Glycogen is stored with several times its weight in water, which moves the scale when carbohydrate intake changes.',
    checked: '2026-12-20',
  },
  {
    id: 'orsama-2014',
    title: 'Weight rhythms: weight increases during weekends and decreases during weekdays (Orsama AL et al., Obesity Facts)',
    publisher: 'Karger',
    year: 2014,
    url: 'https://doi.org/10.1159/000356147',
    usedFor: 'In 80 adults’ daily weigh-ins, weight was higher after weekends and fell through the week; such swings are normal, not gain.',
    checked: '2026-12-20',
  },
  {
    id: 'turicchi-2020',
    title: 'Weekly, seasonal and holiday body weight fluctuation patterns among individuals engaged in a European multi-centre behavioural weight loss maintenance intervention (Turicchi J et al., PLoS One)',
    publisher: 'PLOS',
    year: 2020,
    url: 'https://doi.org/10.1371/journal.pone.0232152',
    usedFor: 'Weight followed a weekly cycle of about 0.35% and rose by about 1.35% over Christmas, in some 1,400 people.',
    checked: '2026-12-20',
  },
  {
    id: 'ross-2000',
    title: 'Reduction in obesity and related comorbid conditions after diet-induced weight loss or exercise-induced weight loss in men (Ross R et al., Ann Intern Med)',
    publisher: 'American College of Physicians',
    year: 2000,
    url: 'https://doi.org/10.7326/0003-4819-133-2-200007180-00008',
    usedFor: 'In a 3-month trial, exercise without weight loss reduced abdominal and visceral fat (measured by MRI) while body weight stayed the same.',
    checked: '2026-12-20',
  },
  {
    id: 'ross-2020',
    title: 'Waist circumference as a vital sign in clinical practice: a Consensus Statement from the IAS and ICCR Working Group on Visceral Obesity (Ross R et al., Nat Rev Endocrinol)',
    publisher: 'Nature Reviews Endocrinology',
    year: 2020,
    url: 'https://doi.org/10.1038/s41574-019-0310-7',
    usedFor: 'Waist adds information beyond body weight and BMI; it can fall with exercise or diet with or without weight loss; measure the same way every time; self-measurement tends to read 1–3 cm low.',
    checked: '2026-12-20',
  },
  {
    id: 'barakat-2020',
    title: 'Body Recomposition: Can Trained Individuals Build Muscle and Lose Fat at the Same Time? (Barakat C et al., Strength Cond J)',
    publisher: 'National Strength and Conditioning Association',
    year: 2020,
    url: 'https://doi.org/10.1519/SSC.0000000000000584',
    usedFor: 'Recomposition — gaining muscle while losing fat — is documented, including in trained people, with resistance training and adequate nutrition.',
    checked: '2026-12-20',
  },
  {
    id: 'bosy-westphal-2008',
    title: 'Accuracy of bioelectrical impedance consumer devices for measurement of body composition in comparison to whole body magnetic resonance imaging and dual X-ray absorptiometry (Bosy-Westphal A et al., Obesity Facts)',
    publisher: 'Karger',
    year: 2008,
    url: 'https://doi.org/10.1159/000176061',
    usedFor: 'Foot-to-foot consumer scales had systematic bias; an individual’s body fat reading could be off by up to about 15 percentage points.',
    checked: '2026-12-20',
  },
  {
    id: 'kyle-2004',
    title: 'Bioelectrical impedance analysis — part II: utilization in clinical practice (Kyle UG et al., ESPEN guidelines, Clin Nutr)',
    publisher: 'European Society for Clinical Nutrition and Metabolism',
    year: 2004,
    url: 'https://doi.org/10.1016/j.clnu.2004.09.012',
    usedFor: 'Impedance readings are reliable only when hydration is stable, and changes over time need cautious interpretation.',
    checked: '2026-12-20',
  },
];

export function source(id: string): Source {
  const found = SOURCES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown source ${id}`);
  return found;
}
