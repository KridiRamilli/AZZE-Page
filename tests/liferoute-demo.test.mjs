import test from 'node:test';
import assert from 'node:assert/strict';
import { calls, compareRoutes, dispatchFrame, greenLights } from '../liferoute-demo.js';

test('each caller provides a location and an incident, then answers a follow-up question', () => {
  assert.deepEqual(calls.map(c => c.unit), ['Ambulance', 'Police', 'Fire engine']);
  assert.deepEqual(calls.map(c => c.destination), ['Sheshi Skënderbej', 'Rruga e Kavajës', 'Rruga e Dibrës']);
  for (const call of calls) {
    assert.ok(call.transcript.includes(call.incident));
    assert.ok(call.transcript.indexOf(call.destination) > call.transcript.indexOf(call.incident));
    assert.ok(call.question.endsWith('?'));
    assert.ok((call.transcript + ' ' + call.reply).includes(call.landmark));
  }
});

test('the patient gives the full location before the operator asks about the injury', () => {
  const ambulance = calls.find(call => call.unit === 'Ambulance');
  assert.ok(ambulance.transcript.includes(ambulance.landmark));
  assert.match(ambulance.question, /leg bleeding/i);
  assert.match(ambulance.reply, /below my knee/i);
  assert.equal(ambulance.detail, 'Below the knee');
});

test('each selected route clears four intersections in order, ahead of the vehicle', () => {
  for (const call of calls) {
    const { signals } = compareRoutes(call.routes).fastest;
    assert.equal(signals.length, 4);
    assert.equal(greenLights(signals, 0), 0);
    signals.forEach(([stop], i) => {
      assert.ok(stop > 0 && stop < 1);
      assert.equal(greenLights(signals, stop - .14), i);
      assert.equal(greenLights(signals, stop - .12), i + 1);
      assert.equal(greenLights(signals, stop), i + 1);
    });
    assert.equal(greenLights(signals, 1), 4);
    assert.equal(greenLights(signals, 0), 0);
  }
});

test('bridge traffic changes which route is fastest for the ambulance', () => {
  const { routes } = calls[0];
  const { fastest, alternate, saved } = compareRoutes(routes);
  assert.equal(fastest.time, 212);
  assert.equal(alternate.time, 310);
  assert.equal(saved, 98);
  assert.equal(compareRoutes(routes.map(r => ({ ...r, delay: 0 }))).fastest.path, alternate.path);
});

test('the operator receives the reply before route comparison, selection and movement', () => {
  const frame = elapsed => dispatchFrame(elapsed, compareRoutes(calls[0].routes).fastest.time);
  assert.equal(frame(0).phase, 'listening');
  assert.equal(frame(3200).phase, 'suggesting');
  assert.equal(frame(7000).phase, 'confirmed');
  assert.deepEqual(frame(10900), { phase: 'comparing', progress: 0, drawn: .5, eta: '3:32' });
  assert.deepEqual(frame(13200), { phase: 'routing', progress: 0, drawn: 1, eta: '3:32' });
  assert.deepEqual(frame(19550), { phase: 'moving', progress: .5, drawn: 1, eta: '1:46' });
});

test('ETA counts down along the fastest route and settles at arrival', () => {
  for (const call of calls) {
    const { fastest, alternate } = compareRoutes(call.routes);
    assert.notEqual(fastest.path, alternate.path);
    assert.ok(fastest.time < alternate.time);
    let previous = fastest.time;
    for (let elapsed = 0; elapsed < 23800; elapsed += 100) {
      const { eta, progress } = dispatchFrame(elapsed, fastest.time);
      const [minutes, seconds] = eta.split(':').map(Number);
      const remaining = minutes * 60 + seconds;
      assert.ok(remaining > 0 && remaining <= previous);
      assert.equal(remaining, Math.ceil(fastest.time * (1 - progress)));
      previous = remaining;
    }
    const arrived = { phase: 'arrived', progress: 1, drawn: 1, eta: '0:00' };
    assert.deepEqual(dispatchFrame(23800, fastest.time), arrived);
    assert.deepEqual(dispatchFrame(60000, fastest.time), arrived);
  }
});
