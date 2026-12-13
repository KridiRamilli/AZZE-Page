import test from 'node:test';
import assert from 'node:assert/strict';
import { replyFrame, sources } from '../akti-demo.js';

test('each AKTI input has three questions with a specific source excerpt', () => {
  assert.deepEqual(sources.map(s => s.file), ['Launch.png', 'Demo.mp4', 'Returns.pdf', 'Sales.xlsx']);
  for (const { questions } of sources) {
    assert.equal(questions.length, 3);
    assert.equal(new Set(questions.map(q => q[0])).size, 3);
    assert.equal(new Set(questions.map(q => q[2])).size, 3);
    for (const [prompt, answer, location, excerpt] of questions) {
      assert.ok(prompt.endsWith('?') && answer && location && excerpt);
      assert.equal(replyFrame(answer, 5000), answer);
    }
  }
});

test('retrieval precedes typing and the finished answer has no cursor', () => {
  const frame = ms => replyFrame('Yes', ms);
  assert.equal(frame(0), 'Searching…');
  assert.equal(frame(850), 'Reading…');
  assert.equal(frame(1750), '▏');
  assert.equal(frame(1785), 'Y▏');
  assert.equal(frame(1855), 'Yes');
});
