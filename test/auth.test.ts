import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT } from 'jose';
import { authorize, issueToken } from '../local/auth';

const key = randomBytes(32);

test('accepts a local token only with the signing key for this run', async () => {
  const header = 'Bearer ' + await issueToken(key);
  assert.equal(await authorize(header, key), 200);
  assert.equal(await authorize(header, randomBytes(32)), 401);
});

test('requires a bearer token', async () => {
  for (const header of [undefined, 'Basic user', 'Bearer malformed']) {
    assert.equal(await authorize(header, key), 401);
  }
});

test('checks expiry, issuer, audience and write permission', async () => {
  const claims = {
    iss: 'http://127.0.0.1:3000', aud: 'donations-task',
    exp: Math.floor(Date.now() / 1000) + 60, scope: 'donations:write'
  };
  for (const change of [{ exp: 1 }, { exp: undefined }, { iss: 'other' },
    { aud: 'other' }, { scope: 'donations:read' }]) {
    const token = await new SignJWT({ ...claims, ...change })
      .setProtectedHeader({ alg: 'HS256' }).sign(key);
    assert.equal(await authorize('Bearer ' + token, key), change.scope ? 403 : 401);
  }
});
