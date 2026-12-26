import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_FOUNDATION_LESSONS,
  getFoundationLessonsByCategory,
  MATH_FOUNDATION_CATEGORIES,
  verifyDagIntegrity,
} from '../data/foundations/graph.ts';
import { RW_FOUNDATION_CATEGORY, RW_FOUNDATION_LESSONS } from '../data/foundations/rwFoundations.ts';
import { DOMAINS } from '../data/curriculum.ts';

test('Math Foundations has exactly 9 categories A–I with zero standalone Number Sense / Arithmetic', () => {
  assert.equal(MATH_FOUNDATION_CATEGORIES.length, 9);
  const codes = MATH_FOUNDATION_CATEGORIES.map((c) => c.code);
  assert.deepEqual(codes, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);

  for (const cat of MATH_FOUNDATION_CATEGORIES) {
    assert.equal(/number\s+sense/i.test(cat.title), false, `Forbidden label in ${cat.title}`);
    assert.equal(/^arithmetic$/i.test(cat.title.trim()), false, `Forbidden standalone Arithmetic title: ${cat.title}`);
    assert.ok(getFoundationLessonsByCategory(cat.id).length > 0, `Category ${cat.code} has no lessons`);
  }

  for (const d of DOMAINS) {
    assert.equal(/number\s+sense\s+and\s+arithmetic/i.test(d.name), false, `Forbidden domain name: ${d.name}`);
  }
});

test('RW Foundations covers 19 topics across dedicated lessons', () => {
  assert.ok(RW_FOUNDATION_LESSONS.length >= 6, 'Expected multiple RW foundation lessons');
  assert.ok(RW_FOUNDATION_CATEGORY.subtopics.length >= 19, `Expected >=19 RW subtopics, got ${RW_FOUNDATION_CATEGORY.subtopics.length}`);
});

test('All foundation lessons contain required instructional sections and valid mastery checks', () => {
  assert.ok(ALL_FOUNDATION_LESSONS.length >= 30, `Expected full curriculum, got ${ALL_FOUNDATION_LESSONS.length}`);
  const seenIds = new Set<string>();
  for (const lesson of ALL_FOUNDATION_LESSONS) {
    assert.equal(seenIds.has(lesson.id), false, `Duplicate lesson id: ${lesson.id}`);
    seenIds.add(lesson.id);
    assert.ok(lesson.intuitiveExplanation.trim().length > 10, `${lesson.id} missing intuitiveExplanation`);
    assert.ok(lesson.definitionAndMeaning.trim().length > 10, `${lesson.id} missing definitionAndMeaning`);
    assert.ok(lesson.whyItWorks.trim().length > 10, `${lesson.id} missing whyItWorks`);
    assert.ok(lesson.workedExamples.length >= 1, `${lesson.id} missing workedExamples`);
    assert.ok(lesson.commonMisconceptions.length >= 1, `${lesson.id} missing commonMisconceptions`);
    assert.ok(lesson.progressivePractice.length >= 2, `${lesson.id} needs >=2 progressivePractice items`);
    assert.ok(lesson.masteryCheck.length >= 2, `${lesson.id} needs >=2 masteryCheck items`);
  }
});

test('Foundations prerequisite dependency graph is acyclic with zero missing references', () => {
  const integrity = verifyDagIntegrity();
  assert.equal(integrity.valid, true, `DAG integrity failed: ${JSON.stringify(integrity)}`);
  assert.equal(integrity.hasCycle, false);
  assert.equal(integrity.missingRefs.length, 0);
});
