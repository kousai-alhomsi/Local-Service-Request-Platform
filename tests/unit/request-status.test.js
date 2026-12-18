import test from 'node:test';
import assert from 'node:assert/strict';
import { canTransitionRequest } from '../../server/request-status.js';

test('a pending request can be accepted or rejected', () => {
  assert.equal(canTransitionRequest('pending', 'accepted'), true);
  assert.equal(canTransitionRequest('pending', 'rejected'), true);
  assert.equal(canTransitionRequest('pending', 'completed'), false);
});

test('accepted requests move through progress to completion', () => {
  assert.equal(canTransitionRequest('accepted', 'progress'), true);
  assert.equal(canTransitionRequest('progress', 'completed'), true);
  assert.equal(canTransitionRequest('accepted', 'completed'), false);
});

test('finished or unknown states cannot move to another state', () => {
  assert.equal(canTransitionRequest('completed', 'progress'), false);
  assert.equal(canTransitionRequest('rejected', 'accepted'), false);
  assert.equal(canTransitionRequest('unknown', 'pending'), false);
});
