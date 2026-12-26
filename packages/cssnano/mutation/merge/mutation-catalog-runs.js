export const name = 'merge-runs';

/**
 * @param {string} path
 * @return {string}
 */
function source(path) {
  return new URL(`../../src/${path}`, import.meta.url).href;
}

export const target = source('plugins/postcss-discard-empty/discardRecords.js');
export const test = new URL(
  '../../test/merge/revertRule.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'discardEmpty removes a node between two runs',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '  if (apart && isRuleOrAtRuleKind(record.kind)) return false;\n',
    replace: '',
  },
  {
    name: 'a transform removal with discardEmpty joins two runs',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '  if (separatesDependentRuns(records, tokenLists, index)) return;\n',
    replace: '',
  },
  {
    name: 'a transform removal joins two runs',
    target: source('run/walkUp.js'),
    find: '            if (!separatesDependentRuns(records, context.tokenLists, index)) {',
    replace: '            if (true) {',
  },
  {
    name: 'the longhand merge reads across an empty rule',
    target: source('merge/longhand/recordDeclarations.js'),
    find: '      (record.kind === RULE &&\n        keepsRunsApart(records, context.tokenLists, container))',
    replace: '      false',
  },
];
