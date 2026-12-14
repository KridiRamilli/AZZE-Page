import test from 'node:test';
import assert from 'node:assert/strict';
import { boardFrame, boardProblem } from '../board-demo.js';

test('the board finishes writing before drawing and solving', () => {
  assert.deepEqual(boardFrame(0), { ink: 0, diagram: 0, phase: 'write' });
  assert.deepEqual(boardFrame(2100), { ink: 1, diagram: 0, phase: 'draw' });
  assert.equal(boardFrame(3150).diagram, .5);
  assert.deepEqual(boardFrame(4200), { ink: 1, diagram: 1, phase: 'solve' });
  assert.deepEqual(boardFrame(6000), { ink: 1, diagram: 1, phase: 'complete' });
  assert.deepEqual(boardFrame(10000), boardFrame(6000));
});

test('triangle practice uses new dimensions with the same proportions', () => {
  const example = boardProblem('triangle');
  const quiz = boardProblem('triangle', true);
  assert.equal(example.answer, 5);
  assert.equal(quiz.answer, 10);
  assert.equal(example.a / example.b, quiz.a / quiz.b);
  for (const { a, b, answer } of [example, quiz]) assert.equal(Math.hypot(a, b), answer);
});

test('the cube volume counts all the layers', () => {
  for (const practice of [false, true]) {
    const { n, answer, working } = boardProblem('cube', practice);
    assert.equal(n, practice ? 2 : 3);
    assert.equal(working, `${n} × ${n} = ${n * n}`);
    assert.equal(answer, n * n * n);
  }
});

test('each quiz has three distinct answers with exactly one correct option', () => {
  for (const shape of ['triangle', 'cube']) {
    const { answer, choices } = boardProblem(shape, true);
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices).size, 3);
    assert.ok(choices.includes(answer));
  }
});
