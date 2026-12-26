import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import { createRunContext } from '../../src/run/runContext.js';
import { recordDeclaration } from '../../src/ir/tree/buildRecords.js';
import {
  areIndependent,
  dependentDeclarations,
} from '../../src/ir/independence.js';

const context = createRunContext();

/** @param {string} css the declarations of one group */
const groupOf = (css) =>
  postcss
    .parse(`a{${css}}`)
    .first.nodes.map((node) => recordDeclaration(node, context));

describe('areIndependent', () => {
  const dependent = [
    ['color:red', 'color:revert-rule'],
    ['color:red', 'color:revert-rule!important'],
    ['color:red!important', 'color:revert-rule'],
    ['background-color:red', 'background:revert-rule'],
    ['background:red', 'background-color:revert-rule'],
    ['color:red', 'all:revert-rule'],
    ['all:unset', 'color:revert-rule'],
    ['margin-left:0', 'margin-inline-start:revert-rule'],
    ['margin-inline:0', 'margin-top:1px;margin-left:revert-rule'],
    ['--a:red', '--a:revert-rule'],
    ['COLOR:red', 'color:REVERT-RULE'],
    ['color:red', 'color:var(--x,revert-rule)'],
    ['color:revert-rule', 'color:revert-rule'],
  ];
  for (const [a, b] of dependent) {
    test(`is false for ${a} and ${b}, in either order`, () => {
      assert.deepEqual(
        [
          areIndependent(context.tokenLists, groupOf(a), groupOf(b)),
          areIndependent(context.tokenLists, groupOf(b), groupOf(a)),
        ],
        [false, false]
      );
    });
  }

  const independent = [
    ['color:red', 'top:revert-rule'],
    ['color:red', 'color:blue'],
    ['direction:rtl', 'all:revert-rule'],
    ['--a:red', 'all:revert-rule'],
    ['--a:red', '--A:revert-rule'],
    ['color:red;color:revert-rule', 'top:0'],
  ];
  for (const [a, b] of independent) {
    test(`is true for ${a} and ${b}`, () => {
      assert.strictEqual(
        areIndependent(context.tokenLists, groupOf(a), groupOf(b)),
        true
      );
    });
  }
});

describe('dependentDeclarations', () => {
  test('names each declaration that a rollback ties to another', () => {
    const group = groupOf('color:red;top:0;color:revert-rule');
    const found = dependentDeclarations(context.tokenLists, group);
    assert.deepEqual(
      group.map((declaration) => found.has(declaration)),
      [true, false, true]
    );
  });

  test('names none for a rollback that stands alone', () => {
    const group = groupOf('color:revert-rule;top:0');
    assert.strictEqual(
      dependentDeclarations(context.tokenLists, group).size,
      0
    );
  });
});
