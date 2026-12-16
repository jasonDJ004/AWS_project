import assert from 'node:assert/strict'
import test from 'node:test'
import { estimate, getState, limits, presets } from './model.mjs'

test('the launch sample exceeds all three projected allowances', () => {
  assert.deepEqual(estimate(presets.launch), { transfer: 110.5, requests: 1_190_000, compute: 5.3 })
  for (const [key, value] of Object.entries(estimate(presets.launch))) {
    assert.equal(getState(value, limits[key]).text, 'Over limit')
  }
})

test('the three changes bring the launch sample below each allowance', () => {
  const result = estimate(presets.launch, new Set(['compress', 'requests', 'deploys']))
  assert.ok(Math.abs(result.transfer - 71.825) < 1e-9)
  assert.equal(result.requests, 892_500)
  assert.equal(result.compute, 3.65)
})

test('grouping deploys rounds up and affects only build compute', () => {
  const usage = { ...presets.launch, deploys: 3, buildMinutes: 60 }
  assert.deepEqual(estimate(usage, new Set(['deploys'])), { transfer: 110.5, requests: 1_190_000, compute: 4 })
  assert.equal(estimate({ ...usage, deploys: 1 }, new Set(['deploys'])).compute, 3)
})

test('empty workload and exact allowance use distinct states', () => {
  assert.deepEqual(estimate(presets.custom), { transfer: 0, requests: 0, compute: 0 })
  assert.equal(getState(79.99, 100).key, 'good')
  assert.equal(getState(80, 100).key, 'near')
  assert.equal(getState(100, 100).text, 'At limit')
})
