import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createHandler } from '../src/api';
import { createNotifier } from '../src/thanks';

import { writeFileSync } from 'node:fs';
import { authorize, issueToken } from './auth';

const key = randomBytes(32);
const donations = new Map<string, Set<string>>();
const notify = createNotifier(async (_, message) => {
  console.log(JSON.stringify({ event: 'sms_preview', message }));
});

const submit = createHandler(async ({ phone, donationId }) => {
  const ids = donations.get(phone) ?? new Set<string>();
  if (ids.has(donationId)) return false;

  ids.add(donationId);
  donations.set(phone, ids);

  const NewImage = { phone: { S: phone }, donationIds: { SS: [...ids] } };
  await notify({ Records: [{ eventID: randomUUID(), dynamodb: { NewImage } }] });
  return true;
});

createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/donations') {
    res.writeHead(404).end('Use POST /donations\n');
    return;
  }

  const status = await authorize(req.headers.authorization, key);
  if (status !== 200) {
    if (status === 401) res.setHeader('WWW-Authenticate', 'Bearer');
    res.writeHead(status).end(status === 401 ? 'Unauthorized\n' : 'Forbidden\n');
    return;
  }

  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) {
      res.writeHead(413).end();
      return;
    }
  }

  const result = await submit({ body, requestContext: { requestId: randomUUID() } });
  res.writeHead(result.statusCode).end(result.body + '\n');
}).listen(3000, '127.0.0.1', async () => {
  const token = await issueToken(key);
  writeFileSync('dist/local/token', token, { mode: 0o600 });
  if (process.argv.includes('--copy-token')) {
    const result = spawnSync('pbcopy', { input: token });
    if (result.status === 0) {
      console.log('Token copied. Paste it into Postman under Authorization > Bearer Token.');
    } else {
      console.error('Clipboard unavailable. The token is in dist/local/token.');
    }
  } else {
    console.log('Copy the test token with pbcopy < dist/local/token');
  }
  console.log('Listening on http://127.0.0.1:3000/donations');
});
