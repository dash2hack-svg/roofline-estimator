import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateEstimate, updateRoofPlane } from './estimate.js';

const catalog = {
  shingle: [{ id: 'shingle', price: 40, packSize: 3 }],
  underlayment: [{ id: 'underlayment', price: 75, coverage: 10 }],
  ice: [{ id: 'ice', price: 70, coverage: 2 }],
  ridge: [{ id: 'ridge', price: 60, coverage: 30 }],
};

const createJob = (planes) => ({
  planes,
  waste: 10,
  laborRate: 165,
  tearOff: 0,
  disposal: 0,
  permit: 0,
  tax: 0,
  markup: 15,
  selected: { shingle: 'shingle', underlayment: 'underlayment', ice: 'ice', ridge: 'ridge' },
});

test('proposal readiness requires every measurable roof plane to be verified', () => {
  const totals = calculateEstimate(createJob([
    { id: 1, length: 20, width: 10, pitch: 0, verified: true },
    { id: 2, length: 15, width: 10, pitch: 6, verified: false },
  ]), catalog);

  assert.equal(totals.ready, false);
  assert.equal(totals.total, 0);
});

test('a verified flat roof plane is valid for proposal readiness', () => {
  const totals = calculateEstimate(createJob([
    { id: 1, length: 20, width: 10, pitch: 0, verified: true },
  ]), catalog);

  assert.equal(totals.ready, true);
  assert.ok(totals.total > 0);
});

test('changing a measured dimension invalidates that plane verification', () => {
  const planes = [{ id: 1, length: 20, width: 10, pitch: 6, verified: true }];

  assert.equal(updateRoofPlane(planes, 1, { length: 21 })[0].verified, false);
  assert.equal(updateRoofPlane(planes, 1, { name: 'North' })[0].verified, true);
});
