import type { GearItem } from '../types';
import { GUITARS } from './guitars.ts';
import { EXTRA_GUITARS } from './guitarsExtra.ts';
import { EFFECTORS } from './effectors.ts';
import { EXTRA_EFFECTORS } from './effectorsExtra.ts';
import { JAPAN_EFFECTORS } from './effectorsJapan.ts';

export const BUILTIN_GEARS: GearItem[] = [
  ...GUITARS,
  ...EXTRA_GUITARS,
  ...EFFECTORS,
  ...EXTRA_EFFECTORS,
  ...JAPAN_EFFECTORS,
];

export { GUITARS, EXTRA_GUITARS, EFFECTORS, EXTRA_EFFECTORS, JAPAN_EFFECTORS };
