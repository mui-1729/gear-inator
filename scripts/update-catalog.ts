import { readFileSync, writeFileSync } from 'node:fs';
import { BUILTIN_GEARS } from '../src/data/index.ts';

const path = new URL('../README.md', import.meta.url);
const current = readFileSync(path, 'utf8');
const guitars = BUILTIN_GEARS.filter((g) => g.category === 'guitar').length;
const total = BUILTIN_GEARS.length;
const line = `- **全 ${total} 機種収録（ギター ${guitars} / エフェクター ${total - guitars}）**`;
const pattern = /<!-- catalog:start -->\r?\n.*?\r?\n<!-- catalog:end -->/;
if (!pattern.test(current)) throw new Error('README catalog markers missing');
const next = current.replace(
  pattern,
  `<!-- catalog:start -->
${line}
<!-- catalog:end -->`,
);
if (current !== next) writeFileSync(path, next);
