/**
 * Where the tape sits on the two figure drawings, as fractions of the
 * image (cx, cy) and of its width (rx). Generated from the app's
 * MeasurementTip.tape levels by scanning each drawing's alpha at that level,
 * the way the app places its animated tape, so the web and the app agree.
 */
export type Figure = 'female' | 'male';
export interface Spot { cx: number; cy: number; rx: number }

export const FIGURE_ASPECT = 1.5;

export const SPOTS: Record<Figure, Record<string, Spot>> = {
  female: {
    neck: { cx: 0.4995, cy: 0.1549, rx: 0.0435 },
    shoulders: { cx: 0.4995, cy: 0.2383, rx: 0.1782 },
    chest: { cx: 0.5, cy: 0.2806, rx: 0.1199 },
    upper_arm_right: { cx: 0.3423, cy: 0.3327, rx: 0.0376 },
    upper_arm_left: { cx: 0.6567, cy: 0.3327, rx: 0.0376 },
    waist: { cx: 0.4995, cy: 0.3516, rx: 0.0991 },
    hips: { cx: 0.5, cy: 0.4701, rx: 0.1602 },
    thigh_right: { cx: 0.416, cy: 0.5456, rx: 0.0771 },
    thigh_left: { cx: 0.583, cy: 0.5456, rx: 0.0771 },
    calf_right: { cx: 0.3975, cy: 0.7533, rx: 0.0566 },
    calf_left: { cx: 0.6016, cy: 0.7533, rx: 0.0566 },
    weight: { cx: 0.5, cy: 0.9727, rx: 0.12 },
  },
  male: {
    neck: { cx: 0.4995, cy: 0.1354, rx: 0.0552 },
    shoulders: { cx: 0.4995, cy: 0.2246, rx: 0.2075 },
    chest: { cx: 0.5, cy: 0.265, rx: 0.1334 },
    upper_arm_right: { cx: 0.3203, cy: 0.3197, rx: 0.0439 },
    upper_arm_left: { cx: 0.6787, cy: 0.3197, rx: 0.0439 },
    waist: { cx: 0.4995, cy: 0.3861, rx: 0.1235 },
    hips: { cx: 0.4995, cy: 0.4857, rx: 0.1499 },
    thigh_right: { cx: 0.4209, cy: 0.5332, rx: 0.0771 },
    thigh_left: { cx: 0.5786, cy: 0.5332, rx: 0.0767 },
    calf_right: { cx: 0.395, cy: 0.7422, rx: 0.0591 },
    calf_left: { cx: 0.6045, cy: 0.7422, rx: 0.0586 },
    weight: { cx: 0.5, cy: 0.9622, rx: 0.12 },
  },
};
