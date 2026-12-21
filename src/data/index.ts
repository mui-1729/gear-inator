import { expandVariants } from './variants.ts';
import { withFenderJapan } from './fenderJapan.ts';
import type { GearItem } from '../types';
import { GUITARS } from './guitars.ts';
import { EXTRA_GUITARS } from './guitarsExtra.ts';
import { EXPANSION_GUITARS } from './guitarsExpansion.ts';
import { BOUTIQUE_JP_GUITARS } from './guitarsBoutiqueJp.ts';
import { EFFECTORS } from './effectors.ts';
import { EXTRA_EFFECTORS } from './effectorsExtra.ts';
import { JAPAN_EFFECTORS } from './effectorsJapan.ts';
import { EXPANSION_EFFECTORS } from './effectorsExpansion.ts';
import { BOUTIQUE_JP_EFFECTORS } from './effectorsBoutiqueJp.ts';

export const BUILTIN_GEARS: GearItem[] = withFenderJapan(
  expandVariants([
    ...GUITARS,
    ...EXTRA_GUITARS,
    ...EXPANSION_GUITARS,
    ...BOUTIQUE_JP_GUITARS,
    ...EFFECTORS,
    ...EXTRA_EFFECTORS,
    ...JAPAN_EFFECTORS,
    ...EXPANSION_EFFECTORS,
    ...BOUTIQUE_JP_EFFECTORS,
  ]),
);

export {
  GUITARS,
  EXTRA_GUITARS,
  EXPANSION_GUITARS,
  BOUTIQUE_JP_GUITARS,
  EFFECTORS,
  EXTRA_EFFECTORS,
  JAPAN_EFFECTORS,
  EXPANSION_EFFECTORS,
  BOUTIQUE_JP_EFFECTORS,
};
