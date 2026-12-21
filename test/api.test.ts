import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../src/api';

const donation = { phone: '+447700900123', donationId: 'gift-1' };
const request = { body: JSON.stringify(donation), requestContext: { requestId: 'abc' } };

test('returns 201 for a new donation and 200 for a retry', async () => {
  const seen = new Set<string>();
  const submit = createHandler(async input => {
    assert.deepEqual(input, donation);
    if (seen.has(input.donationId)) return false;
    seen.add(input.donationId);
    return true;
  });

  assert.equal((await submit(request)).statusCode, 201);
  assert.equal((await submit(request)).statusCode, 200);
});

test('invalid requests never reach storage', async () => {
  const submit = createHandler(async () => assert.fail('unexpected write'));
  assert.equal((await submit({ ...request, body: '{}' })).statusCode, 400);
});

test('a failed write can be retried without exposing error details', async () => {
  const submit = createHandler(async () => { throw new Error(donation.phone); });
  const response = await submit(request);
  assert.equal(response.statusCode, 503);
  assert.ok(!response.body.includes(donation.phone));
});
