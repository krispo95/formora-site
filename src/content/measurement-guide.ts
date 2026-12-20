/**
 * How to measure each body area, for the measurement guide (T03).
 *
 * The where/how/avoid lines are the Formora app's own "How to measure"
 * tips, so the site and the app teach the same protocol. Where the app
 * words a step differently for the men's figure, `male` holds that text.
 */

export interface Line {
  text: string;
  /** The men's-figure wording, when the protocol itself differs. */
  male?: string;
}

export interface Zone {
  id: string;
  title: string;
  /** Position in the measuring sequence, top to bottom after the scale. */
  order: number;
  /** Site ids (see SITES) drawn on the figure; two for left/right pairs. */
  spots: readonly string[];
  where: Line;
  posture: Line;
  steps: readonly [string, string, string];
  mistake: Line;
  /** Which of several accepted methods Formora uses, when there is a choice. */
  protocol?: string;
}

export const LIMB_NOTE = 'Measure left and right separately and always in the same order. They are rarely the same, and mixing up the sides between dates looks like a change that never happened.';

export const ZONES: readonly Zone[] = [
  {
    id: 'weight', title: 'Weight', order: 1, spots: ['weight'],
    where: { text: 'Weigh yourself in the morning, before you eat and after using the bathroom.' },
    posture: { text: 'Put the scale on a hard, flat floor and stand still until the number settles.' },
    steps: [
      'Use the bathroom, then step on the scale before eating or drinking.',
      'Stand in the middle of the scale in the same amount of clothing as last time.',
      'Write the number down before you measure anything else.',
    ],
    mistake: { text: 'In the evening or after a workout your weight jumps around because of water. Don’t compare those numbers with morning ones.' },
  },
  {
    id: 'neck', title: 'Neck', order: 2, spots: ['neck'],
    where: {
      text: 'The tape goes around the narrowest part of your neck, about halfway up.',
      male: 'The tape goes around your neck just below the Adam’s apple.',
    },
    posture: { text: 'Keep your head straight and look ahead. The tape touches the skin without pressing.' },
    steps: [
      'Stand facing a mirror with your shoulders relaxed.',
      'Wrap the tape around the neck at that level, keeping it level all the way round.',
      'Read the number while you look straight ahead.',
    ],
    mistake: { text: 'Don’t lower your chin. It makes the neck wider.' },
  },
  {
    id: 'shoulders', title: 'Shoulders', order: 3, spots: ['shoulders'],
    where: { text: 'The tape goes around both shoulders at their widest point.' },
    posture: { text: 'Stand straight with your arms down. It’s awkward to do alone, so ask someone to hold the tape across your back.' },
    steps: [
      'Find the widest point of your shoulders in the mirror.',
      'Pass the tape around your back and both shoulders at that height.',
      'Let your arms hang and read the number at the front.',
    ],
    mistake: { text: 'Don’t shrug or squeeze your shoulder blades together.' },
  },
  {
    id: 'chest', title: 'Chest', order: 4, spots: ['chest'],
    where: {
      text: 'The tape goes around the fullest part of your chest.',
      male: 'The tape goes across your chest at nipple level and under the armpits.',
    },
    posture: {
      text: 'Keep your arms down and breathe normally. Check that the tape hasn’t slipped down at the back.',
      male: 'Keep your arms down and breathe normally. Check that the tape lies flat across your shoulder blades.',
    },
    steps: [
      'Raise your arms a little, place the tape, then lower them.',
      'Check in the mirror that the tape is level at the back.',
      'Read the number after a normal breath out.',
    ],
    mistake: {
      text: 'Don’t pull the tape tight, and skip the padded bra.',
      male: 'Don’t puff out your chest or flex your back.',
    },
  },
  {
    id: 'upper_arm', title: 'Upper arms', order: 5, spots: ['upper_arm_right', 'upper_arm_left'],
    where: { text: 'The tape goes around the biggest part of your upper arm, at the peak of the biceps.' },
    posture: { text: 'Bend your elbow and flex. The tape runs straight across the arm.' },
    steps: [
      'Bend the elbow and tighten the arm the same way each time.',
      'Wrap the tape around the highest point of the biceps.',
      'Read the number, then do the other arm.',
    ],
    mistake: { text: 'Measure the same way every time. A flexed and a relaxed biceps give quite different numbers.' },
    protocol: 'Formora measures the upper arm bent and flexed. Measuring it relaxed, hanging straight, is just as common. Either works as long as you never switch.',
  },
  {
    id: 'waist', title: 'Waist', order: 6, spots: ['waist'],
    where: {
      text: 'The tape goes around the narrowest part of your waist, usually just above the belly button.',
      male: 'The tape goes around your belly at the level of the belly button. For men the waist is measured here, not at the narrowest point.',
    },
    posture: { text: 'Stand straight and breathe out gently. The tape lies flat against the skin without digging in.' },
    steps: [
      'Stand with your feet together and your belly relaxed.',
      'Place the tape at your waist landmark and check it is level all round.',
      'Read the number at the end of a gentle breath out.',
    ],
    mistake: { text: 'Don’t suck your stomach in, and don’t measure right after a meal.' },
    protocol: 'There is more than one accepted waist. Formora uses the narrowest point (the belly button for the men’s figure). The WHO protocol uses the point midway between the lowest rib and the top of the hip bone. If a calculator or a clinician asks for a specific one, use theirs for that number — and whichever you track with, keep it every time.',
  },
  {
    id: 'hips', title: 'Hips', order: 7, spots: ['hips'],
    where: { text: 'The tape goes around the fullest part of your buttocks.' },
    posture: { text: 'Stand with your feet together. Use a mirror to check the tape is level and hasn’t slipped at the back.' },
    steps: [
      'Stand side-on to the mirror to find the fullest point.',
      'Pass the tape around at that height, level all round.',
      'Read the number without tightening the tape.',
    ],
    mistake: { text: 'Don’t measure over jeans or thick trousers.' },
  },
  {
    id: 'thigh', title: 'Thighs', order: 8, spots: ['thigh_right', 'thigh_left'],
    where: { text: 'The tape goes around the very top of your thigh, right under the buttock.' },
    posture: { text: 'Stand straight with your weight on both feet and keep the leg relaxed.' },
    steps: [
      'Stand with your feet hip-width apart, weight on both legs.',
      'Wrap the tape right under the buttock, level all round.',
      'Read the number, then do the other leg at the same height.',
    ],
    mistake: { text: 'A little higher or lower and the number changes. Pick a landmark, like a mole, and measure there.' },
  },
  {
    id: 'calf', title: 'Calves', order: 9, spots: ['calf_right', 'calf_left'],
    where: { text: 'The tape goes around the widest part of your calf.' },
    posture: { text: 'Stand flat on your feet and keep the leg relaxed.' },
    steps: [
      'Stand with your weight on both feet.',
      'Slide the tape up and down to find the widest point.',
      'Read the number there, then do the other calf.',
    ],
    mistake: { text: 'Don’t rise onto your toes. It makes the calf bigger.' },
  },
];

export const PAIRED = new Set(['upper_arm', 'thigh', 'calf']);
