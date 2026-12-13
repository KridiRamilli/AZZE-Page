import test from 'node:test';
import assert from 'node:assert/strict';
import { lensPoint, nearestZone } from '../vision-lens.js';

const pair = [{ crop: '0 0 887 887' }, { crop: '887 0 887 887' }];

test('the same screen x crosses the sloped divider at different heights', () => {
  assert.equal(lensPoint(550, 60, 1000, 600, pair).index, 0);
  assert.equal(lensPoint(550, 540, 1000, 600, pair).index, 1);
});

test('the lens follows both SVG slice crops at wide and narrow aspect ratios', () => {
  const cropped = [{ crop: '88 170 728 693' }, { crop: '1057 144 717 704' }];
  for (const [w, h] of [[680, 400], [340, 160], [410, 490]]) {
    const left = lensPoint(.305 * w, h / 2, w, h, cropped);
    const right = lensPoint(.75 * w, h / 2, w, h, cropped);
    assert.deepEqual([left.x, left.y, left.origin], [452, 516.5, 0]);
    assert.deepEqual([right.x, right.y, right.origin], [528.5, 496, 887]);
    assert.equal(left.scale, Math.max(.61 * w / 728, h / 693));
    assert.equal(right.scale, Math.max(.5 * w / 717, h / 704));
  }
});

test('a detection wins over nearby margins while distant areas stay unlabelled', () => {
  const zones = [['Customer', [280, 420, 104, 310]], ['Entrance', [150, 620, 480, 170]]];
  assert.equal(nearestZone(zones, 336, 665), zones[0]);
  assert.equal(nearestZone(zones, 410, 665), zones[1]);
  assert.equal(nearestZone(zones, 420, 804), zones[1]);
  assert.equal(nearestZone(zones, 336, 200), undefined);
});
