import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDonation } from '../src/donation';

const donation = { phone: '+447700900123', donationId: 'gift-1' };

test('accepts an international number and a donation reference', () => {
  assert.deepEqual(parseDonation(JSON.stringify(donation)), donation);
});

test('rejects missing or malformed donation details', () => {
  for (const body of [undefined, '{', 'null', '{}', JSON.stringify({ ...donation, phone: '123' }),
    JSON.stringify({ ...donation, donationId: ' ' })]) {
    assert.equal(parseDonation(body), undefined);
  }
});
