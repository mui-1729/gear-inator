import type { GearItem } from '../types';
import { GUITARS } from './guitars.ts';
import { EXTRA_GUITARS } from './guitarsExtra.ts';
import { EXPANSION_GUITARS } from './guitarsExpansion.ts';
import { EFFECTORS } from './effectors.ts';
import { EXTRA_EFFECTORS } from './effectorsExtra.ts';
import { JAPAN_EFFECTORS } from './effectorsJapan.ts';
import { EXPANSION_EFFECTORS } from './effectorsExpansion.ts';

export const BUILTIN_GEARS: GearItem[] = [
  ...GUITARS,
  ...EXTRA_GUITARS,
  ...EXPANSION_GUITARS,
  ...EFFECTORS,
  ...EXTRA_EFFECTORS,
  ...JAPAN_EFFECTORS,
  ...EXPANSION_EFFECTORS,
];

export {
  GUITARS,
  EXTRA_GUITARS,
  EXPANSION_GUITARS,
  EFFECTORS,
  EXTRA_EFFECTORS,
  JAPAN_EFFECTORS,
  EXPANSION_EFFECTORS,
};
