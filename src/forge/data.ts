export type StepId = 'imagine' | 'sculpt' | 'fill' | 'mold' | 'print' | 'materials' | 'cast';
export type VariantId = 'square' | 'gable' | 'round' | 'crown';
export type MaterialId = 'plaster' | 'stone' | 'epoxy' | 'silicone';

export const STEPS: { id: StepId; label: string }[] = [
  { id: 'imagine', label: 'Imagine' },
  { id: 'sculpt', label: 'Sculpt' },
  { id: 'fill', label: 'Fill gaps' },
  { id: 'mold', label: 'Mold' },
  { id: 'print', label: 'Print' },
  { id: 'materials', label: 'Materials' },
  { id: 'cast', label: 'Cast' },
];

export const VARIANTS: { id: VariantId; label: string }[] = [
  { id: 'square', label: 'Battlements' },
  { id: 'gable', label: 'Gabled roof' },
  { id: 'round', label: 'Round tower' },
  { id: 'crown', label: 'Grapevine' },
];

export interface Material {
  id: MaterialId;
  label: string;
  swatch: string;
  feel: string;
  /** who can pour it */
  safety: string;
  adultOnly: boolean;
  /** grams to buy per cm³ of piece, rough figures */
  gramsPerCm3: number;
  wait: string;
}

// Rough, typical figures for the concept. Check them against the real products before anything is sold.
export const MATERIALS: Material[] = [
  { id: 'plaster', label: 'Plaster', swatch: '#f4efe4', feel: 'White and matte, easy to paint', safety: 'Good first material, with an adult nearby', adultOnly: false, gramsPerCm3: 1.2, wait: 'about 45 minutes' },
  { id: 'stone', label: 'Stone powder', swatch: '#a59a8b', feel: 'Heavy and cool, like carved rock', safety: 'An adult mixes the powder', adultOnly: false, gramsPerCm3: 1.7, wait: 'about 1 hour' },
  { id: 'epoxy', label: 'Epoxy', swatch: '#1f6f8f', feel: 'Glossy and see-through', safety: 'Adults only: gloves and fresh air', adultOnly: true, gramsPerCm3: 1.1, wait: 'about 24 hours' },
  { id: 'silicone', label: 'Silicone', swatch: '#e27d6c', feel: 'Soft and squishy', safety: 'An adult mixes the two parts', adultOnly: false, gramsPerCm3: 1.15, wait: 'about 6 hours' },
];

/** Rough volume in cm³ of a tower piece this many millimetres tall. */
export const pieceVolume = (mm: number) => 0.2 * (mm / 10) ** 3 * 0.4;
/** Diameter of the base in millimetres. */
export const baseWidth = (mm: number) => Math.round(mm * 0.56);
