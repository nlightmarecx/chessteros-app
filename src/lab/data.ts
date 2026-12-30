import type { Text } from '../i18n/lang';

export type StepId = 'concept' | 'sculpt' | 'fill' | 'mold' | 'print' | 'materials' | 'cast';
export type VariantId = 'square' | 'gable' | 'round' | 'crown';
export type MaterialId = 'plaster' | 'stone' | 'epoxy' | 'silicone';

export const STEPS: { id: StepId; label: Text }[] = [
  { id: 'concept', label: { en: 'Concept', ka: 'იდეა' } },
  { id: 'sculpt', label: { en: 'Sculpt', ka: '3D მოდელი' } },
  { id: 'fill', label: { en: 'Fill gaps', ka: 'შევსება' } },
  { id: 'mold', label: { en: 'Mold', ka: 'ყალიბი' } },
  { id: 'print', label: { en: 'Print', ka: 'ბეჭდვა' } },
  { id: 'materials', label: { en: 'Materials', ka: 'მასალა' } },
  { id: 'cast', label: { en: 'Cast', ka: 'ჩამოსხმა' } },
];

export const VARIANTS: { id: VariantId; label: Text }[] = [
  { id: 'square', label: { en: 'Battlements', ka: 'ქონგურები' } },
  { id: 'gable', label: { en: 'Gabled roof', ka: 'ორფერდა სახურავი' } },
  { id: 'round', label: { en: 'Round tower', ka: 'მრგვალი კოშკი' } },
  { id: 'crown', label: { en: 'Grapevine', ka: 'ვაზი' } },
];

export interface Material {
  id: MaterialId;
  label: Text;
  swatch: string;
  feel: Text;
  /** who can pour it */
  safety: Text;
  adultOnly: boolean;
  /** grams to buy per cm³ of piece, rough figures */
  gramsPerCm3: number;
  wait: Text;
}

// Rough, typical figures for the concept. Check them against the real products before anything is sold.
export const MATERIALS: Material[] = [
  { id: 'plaster', label: { en: 'Plaster', ka: 'თაბაშირი' }, swatch: '#f4efe4', feel: { en: 'White and matte, easy to paint', ka: 'თეთრი და მქრქალი, ადვილად იღებება' }, safety: { en: 'Good first material, with an adult nearby', ka: 'კარგია დასაწყისისთვის, უფროსთან ერთად' }, adultOnly: false, gramsPerCm3: 1.2, wait: { en: 'about 45 minutes', ka: 'დაახლოებით 45 წუთი' } },
  { id: 'stone', label: { en: 'Stone powder', ka: 'ქვის ფხვნილი' }, swatch: '#a59a8b', feel: { en: 'Heavy and cool, like carved rock', ka: 'მძიმე და გრილი, როგორც ნათალი ქვა' }, safety: { en: 'An adult mixes the powder', ka: 'ფხვნილს უფროსი ურევს' }, adultOnly: false, gramsPerCm3: 1.7, wait: { en: 'about 1 hour', ka: 'დაახლოებით 1 საათი' } },
  { id: 'epoxy', label: { en: 'Epoxy', ka: 'ეპოქსიდი' }, swatch: '#1f6f8f', feel: { en: 'Glossy and see-through', ka: 'პრიალა და გამჭვირვალე' }, safety: { en: 'Adults only: gloves and fresh air', ka: 'მხოლოდ უფროსებისთვის: ხელთათმანი და სუფთა ჰაერი' }, adultOnly: true, gramsPerCm3: 1.1, wait: { en: 'about 24 hours', ka: 'დაახლოებით 24 საათი' } },
  { id: 'silicone', label: { en: 'Silicone', ka: 'სილიკონი' }, swatch: '#e27d6c', feel: { en: 'Soft and squishy', ka: 'რბილი და დრეკადი' }, safety: { en: 'An adult mixes the two parts', ka: 'ორ ნაწილს უფროსი ურევს' }, adultOnly: false, gramsPerCm3: 1.15, wait: { en: 'about 6 hours', ka: 'დაახლოებით 6 საათი' } },
];

/** Rough volume in cm³ of a tower piece this many millimetres tall. */
export const pieceVolume = (mm: number) => 0.2 * (mm / 10) ** 3 * 0.4;
/** Diameter of the base in millimetres. */
export const baseWidth = (mm: number) => Math.round(mm * 0.56);
