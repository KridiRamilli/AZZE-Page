import test from 'node:test';
import assert from 'node:assert/strict';
import { clipFrame } from '../clip-demo.js';

test('scan follows all three timeline sections before the vertical previews', () => {
  for (const [index, cut] of [315, 640, 1018].entries()) {
    assert.deepEqual(clipFrame(index * 1500), { phase: 'scan', index, progress: 0, playhead: cut });
    assert.deepEqual(clipFrame(4500 + index * 3600), { phase: 'preview', index, progress: 0, playhead: cut });
  }
  assert.deepEqual(clipFrame(15300), { phase: 'done', index: 2, progress: 1, playhead: 1330 });
  assert.deepEqual(clipFrame(60000), clipFrame(15300));
});

test('each thumbnail starts directly on its own cut and stops there', () => {
  for (const [index, end] of [640, 1018, 1330].entries()) {
    const frame = clipFrame(1800, index);
    assert.equal(frame.phase, 'preview');
    assert.equal(frame.progress, .5);
    assert.equal(frame.index, index);
    assert.deepEqual(clipFrame(3600, index), { phase: 'done', index, progress: 1, playhead: end });
  }
});
