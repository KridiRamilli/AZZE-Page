import test from 'node:test';
import assert from 'node:assert/strict';
import { modelFor, trainingFrame } from '../model-demo.js';

test('each input selects the corresponding simulated model and connector', () => {
  assert.equal(modelFor([]), null);
  for (const [source, name, connector] of [
    ['Text', 'LLM', 0], ['Video', 'Vision', 1], ['Images', 'Vision', 1],
    ['Audio', 'Audio', 2], ['Data', 'Predictive', 0],
  ]) {
    assert.deepEqual(modelFor([source]).slice(0, 2), [connector, name]);
  }
});

test('combinations route to the same output regardless of selection order', () => {
  for (const visual of ['Images', 'Video']) {
    assert.deepEqual(modelFor(['Text', visual]).slice(0, 2), [1, 'VLM']);
    assert.deepEqual(modelFor([visual, 'Text']), modelFor(['Text', visual]));
    assert.deepEqual(modelFor(['Audio', visual, 'Data', 'Text']).slice(0, 2), [0, 'Multimodal']);
  }
  assert.deepEqual(modelFor(['Text', 'Audio']).slice(0, 2), [2, 'Speech']);
});

test('the loss chart draws after data arrives and finishes before evaluation', () => {
  assert.equal(trainingFrame(0).chart, 0);
  assert.equal(trainingFrame(900).chart, 0);
  const halfway = trainingFrame(2300);
  assert.equal(halfway.phase, 'Fine-tuning');
  assert.ok(halfway.chart > 0 && halfway.chart < 1);
  assert.equal(trainingFrame(3700).phase, 'Evaluating');
  assert.equal(trainingFrame(3700).chart, 1);
  assert.equal(trainingFrame(4300).phase, 'Preparing model');
  assert.deepEqual(trainingFrame(5000), { progress: 1, phase: 'Simulation complete', chart: 1 });
});
