import type { Quantity } from './units';

/**
 * The body sites the tools know about. Names and order follow the Formora
 * app (MeasurementType), so a comparison made here reads the same as one
 * made there. Left and right are separate sites, never summed.
 */
export interface MeasurementSite {
  /** Stable key, also the CSV column stem (`waist` → `waist_cm`). */
  readonly id: string;
  readonly label: string;
  readonly quantity: Quantity;
}

export const SITES: readonly MeasurementSite[] = [
  { id: 'weight', label: 'Weight', quantity: 'mass' },
  { id: 'waist', label: 'Waist', quantity: 'length' },
  { id: 'hips', label: 'Hips', quantity: 'length' },
  { id: 'chest', label: 'Chest', quantity: 'length' },
  { id: 'shoulders', label: 'Shoulders', quantity: 'length' },
  { id: 'neck', label: 'Neck', quantity: 'length' },
  { id: 'upper_arm_left', label: 'Upper arm (left)', quantity: 'length' },
  { id: 'upper_arm_right', label: 'Upper arm (right)', quantity: 'length' },
  { id: 'thigh_left', label: 'Thigh (left)', quantity: 'length' },
  { id: 'thigh_right', label: 'Thigh (right)', quantity: 'length' },
  { id: 'calf_left', label: 'Calf (left)', quantity: 'length' },
  { id: 'calf_right', label: 'Calf (right)', quantity: 'length' },
];

/** CSV v1 column for a site: `weight_kg`, `waist_cm`, … */
export function csvColumn(site: MeasurementSite): string {
  return `${site.id}_${site.quantity === 'mass' ? 'kg' : 'cm'}`;
}

/** Plausible bounds in canonical units, to catch a typo, not to judge a body. */
export const PLAUSIBLE: Record<Quantity, { min: number; max: number }> = {
  mass: { min: 20, max: 400 },
  length: { min: 5, max: 300 },
};
