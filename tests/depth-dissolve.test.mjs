import test from 'node:test';
import assert from 'node:assert/strict';
import { depthFrame, setDepth } from '../product-signal.js';

test('the scene recedes before losing focus, then dissolves', () => {
  assert.deepEqual(depthFrame(0), { scale: 1, blur: 0, opacity: 1, caption: 1 });
  const early = depthFrame(.07);
  assert.ok(early.scale < 1);
  assert.equal(early.blur, 0);
  assert.equal(early.opacity, 1);
  assert.ok(depthFrame(.4).blur > 0);
  assert.equal(depthFrame(1).opacity, 0);
});

test('the illustrations crossfade without overlapping captions or a blank frame', () => {
  let previous = depthFrame(0);
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const leaving = depthFrame(p);
    const entering = depthFrame(1 - p);
    assert.ok(leaving.scale <= previous.scale);
    assert.ok(leaving.opacity <= previous.opacity);
    assert.ok(leaving.blur >= previous.blur);
    assert.equal(leaving.caption * entering.caption, 0);
    assert.ok(leaving.opacity + entering.opacity > .6);
    previous = leaving;
  }
});

test('resting screens retain no scale, opacity or blur overrides', () => {
  const face = { style: {} };
  setDepth(face, depthFrame(.45));
  assert.match(face.style.filter, /^blur/);
  assert.ok(face.style.scale < 1);
  setDepth(face);
  assert.deepEqual(face.style, { opacity: '', scale: '', filter: '' });
});
