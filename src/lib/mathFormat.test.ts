import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTutorDepth,
  flattenBlocksText,
  parseMathBlocks,
  parseMathExpression,
  stripStrayDelimiters,
  thinkingLevelForDepth,
} from './mathFormat.ts';

test('strips stray and unbalanced LaTeX delimiters while keeping currency', () => {
  assert.equal(stripStrayDelimiters('$2 + 2 = 4$'), '2 + 2 = 4');
  assert.equal(stripStrayDelimiters('$(x + 6) / 2 = 5'), '(x + 6) / 2 = 5');
  assert.equal(stripStrayDelimiters('$$s(s(2))$$'), 's(s(2))');
  assert.equal(stripStrayDelimiters('\\(x^2 + 1\\)'), 'x^2 + 1');
  assert.equal(stripStrayDelimiters('The ticket costs $25 and a snack is $4.50.'), 'The ticket costs $25 and a snack is $4.50.');
});

test('parses fractions, square roots, superscripts, subscripts, and symbols cleanly', () => {
  const fracBlocks = parseMathBlocks('Add $\\frac{1}{2} + \\frac{1}{3} = \\frac{5}{6}$.');
  const renderedFrac = flattenBlocksText(fracBlocks);
  assert.ok(!renderedFrac.includes('$'));
  assert.ok(!renderedFrac.includes('\\frac'));
  assert.ok(renderedFrac.includes('(1/2)'));
  assert.ok(renderedFrac.includes('(5/6)'));

  const exprAtoms = parseMathExpression('\\sqrt{16} + x^2 + x_{1} \\leq 10 \\times 2');
  assert.ok(exprAtoms.some((a) => a.type === 'sqrt'));
  assert.ok(exprAtoms.some((a) => a.type === 'sup'));
  assert.ok(exprAtoms.some((a) => a.type === 'sub'));
  const textJoined = exprAtoms.map((a) => (a.type === 'text' ? a.value : '')).join('');
  assert.ok(textJoined.includes('≤'));
  assert.ok(textJoined.includes('×'));
});

test('never leaks raw $, $$, \\( or \\) for tricky malformed tutor output', () => {
  const messy = [
    'We start with $2 + 2 = 4$.',
    'Next, solve $(x + 6) / 2 = 5',
    '$$s(s(2))$$',
    'Check \\(\\frac{x+6}{2} = 5\\) and \\[x = 4\\].',
    'Broken brace: \\frac{1{2} stays readable.',
  ].join('\n\n');

  const blocks = parseMathBlocks(messy);
  const flat = flattenBlocksText(blocks);
  assert.ok(!flat.includes('$'), `Expected no raw $ in: ${flat}`);
  assert.ok(!flat.includes('\\('), `Expected no raw \\( in: ${flat}`);
  assert.ok(!flat.includes('\\)'), `Expected no raw \\) in: ${flat}`);
  assert.ok(!flat.includes('\\['), `Expected no raw \\[ in: ${flat}`);
  assert.ok(!flat.includes('\\]'), `Expected no raw \\] in: ${flat}`);
  assert.ok(flat.includes('s(s(2))'));
});

test('parses numbered steps and inline emphasis properly', () => {
  const reply = [
    'Multiply both sides by 2:',
    '1. **Clear the fraction:** $(x + 6) / 2 = 5$ becomes $x + 6 = 10$.',
    '2. **Subtract 6:** $x = 4$.',
  ].join('\n');

  const blocks = parseMathBlocks(reply);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[1].type, 'list');
  if (blocks[1].type === 'list') {
    assert.equal(blocks[1].ordered, true);
    assert.equal(blocks[1].items.length, 2);
  }
});

test('classifies tutor depth accurately across all 6 QC questions and comprehensive lessons', () => {
  assert.equal(classifyTutorDepth('Why is 2+2=4?', 'teacher'), 'simple');
  assert.equal(classifyTutorDepth('What is 1/2?', 'teacher'), 'simple');
  assert.equal(classifyTutorDepth('Why is 1/2 + 1/3 not 2/5?', 'teacher'), 'foundational');
  assert.equal(classifyTutorDepth('Solve (x+6)/2 = 5.', 'teacher'), 'sat_problem');
  assert.equal(classifyTutorDepth('Explain why we subtract 6 from both sides.', 'teacher'), 'foundational');
  assert.equal(classifyTutorDepth('What is the difference between mean and median?', 'teacher'), 'simple');
  assert.equal(classifyTutorDepth('Teach me fractions from scratch.', 'teacher'), 'comprehensive');

  assert.equal(thinkingLevelForDepth('simple'), 'minimal');
  assert.equal(thinkingLevelForDepth('foundational'), 'minimal');
  assert.equal(thinkingLevelForDepth('sat_problem'), 'low');
  assert.equal(thinkingLevelForDepth('comprehensive'), 'low');
});

test('does not split decimal divisions into corrupt stacked fractions', () => {
  const blocks = parseMathBlocks('0.85P = 748 → P = 748/0.85 = 880. Also 1.5/2 = 0.75 and answer is 3/4.');
  const flat = flattenBlocksText(blocks);
  assert.ok(!flat.includes('(748/0)'), `Expected 748/0.85 not to split in: ${flat}`);
  assert.ok(flat.includes('748/0.85'), `Expected intact 748/0.85 in: ${flat}`);
  assert.ok(!flat.includes('(5/2)'), `Expected 1.5/2 not to split in: ${flat}`);
  assert.ok(flat.includes('(3/4).'), `Expected trailing-period fraction 3/4 to still stack in: ${flat}`);
});

