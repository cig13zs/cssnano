import { describe, test } from 'node:test';
import { configureValidated } from '../../src/presets/configurePlugins.js';
import { advancedPresetEntries } from '../../src/presets/advancedPlugins.js';
import {
  presetEntryPlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import { MERGE_TRANSFORMS, onlyTransform } from './onlyTransform.js';

// Firefox 162 gives red in each of these, so a nested node must keep the two
// runs of declarations apart.

const merge = processCSSFactory(onlyTransform([...MERGE_TRANSFORMS]));
const discardEmpty = processCSSFactory(presetEntryPlugin('discardEmpty'));
const discardUnused = processCSSFactory(presetEntryPlugin('discardUnused'));
// Both transforms in one run, where a removal also discards what it empties.
const discardBoth = processCSSFactory(
  configureValidated(
    advancedPresetEntries.filter(
      ([, name]) => name === 'discardUnused' || name === 'discardEmpty'
    ),
    { browserslist: { query: 'ie 11' } }
  )
);

const runs = [
  '.a{color:red;.b{}color:revert-rule}',
  '.a{color:red;@media print{}color:revert-rule}',
  '@scope (.a){color:red;.b{}color:revert-rule}',
];

describe('the runs that revert-rule tells apart', () => {
  for (const css of runs) {
    test(`are not merged in ${css}`, merge.passthroughCSS(css));
    test(`are not joined by discardEmpty in ${css}`, async () => {
      await discardEmpty.passthroughCSS(css)();
    });
  }

  test(
    'are not read across by the longhand merge when the rule rolls a property back',
    merge.passthroughCSS(
      '.a{margin-top:1px;.b{}margin:2px;color:red;color:revert-rule}'
    )
  );

  test(
    'are not joined by removing an unused keyframes rule with discardEmpty on',
    discardBoth.passthroughCSS(
      '.a{color:red;@keyframes k{to{top:0}}color:revert-rule}'
    )
  );

  test(
    'are not joined by removing an unused keyframes rule between them',
    discardUnused.passthroughCSS(
      '.a{color:red;@keyframes k{to{top:0}}color:revert-rule}'
    )
  );

  test(
    'do not stop discardEmpty from removing a rule in an independent container',
    discardEmpty.processCSS(
      '.a{color:revert-rule;.b{}top:0}',
      '.a{color:revert-rule;top:0}'
    )
  );
});
