import test from 'node:test';
import assert from 'node:assert/strict';
import { contactFrame } from '../contact-signal.js';
import { depthFrame, setDepth } from '../product-signal.js';

test('the flight connects the resting Smart Board and Contact layouts', () => {
  const start = contactFrame(0);
  const end = contactFrame(1);
  assert.equal(start.board.opacity, 1);
  assert.equal(Math.abs(start.board.lift), 0);
  assert.equal(start.contact.opacity, 0);
  assert.equal(end.board.opacity, 0);
  assert.deepEqual(end.contact, { opacity: 1, lift: 0, caption: 1 });
  for (let i = 0; i <= 100; i++) {
    const { board, contact } = contactFrame(i / 100);
    assert.equal(board.caption * contact.caption, 0);
    assert.ok(board.opacity + contact.opacity > 0);
  }
});

test('the flight clears prior product blur and scale before drawing the trail', () => {
  const face = { style: {} };
  setDepth(face, depthFrame(.35));
  const { board, contact } = contactFrame(.48);
  setDepth(face, board);
  assert.equal(face.style.scale, '');
  assert.equal(face.style.filter, '');
  assert.ok(contact.opacity > 0);
  assert.equal(contact.caption, 0);
});
