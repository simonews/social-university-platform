/**
 * Minimal, dependency-free check for normalizeTagName.
 * The project has no test runner yet, so this is a standalone script:
 *   npm run test:normalize   (-> ts-node src/common/utils/normalize-tag.check.ts)
 * It exits non-zero if any assertion fails.
 */
import assert from 'node:assert/strict';

import { normalizeTagName } from './normalize-tag';

const cases: Array<[string, string]> = [
  ['Analisi 2', 'analisi2'],
  ['ANALISI_2', 'analisi2'],
  ['Analisi-2!', 'analisi2'],
  ['Intelligenza Artificiale', 'intelligenzaartificiale'],
  ['  Padel  ', 'padel'],
  ['Caffè', 'caffe'],
  ['Startup!!!', 'startup'],
];

for (const [input, expected] of cases) {
  assert.equal(normalizeTagName(input), expected, `normalizeTagName(${JSON.stringify(input)})`);
}

console.log(`normalize-tag: ${cases.length}/${cases.length} cases passed`);
