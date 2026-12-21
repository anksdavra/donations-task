import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotifier } from '../src/thanks';

const phone = '+447700900123';

function change(...ids: string[]) {
  return {
    eventID: ids.join('-'),
    dynamodb: { NewImage: { phone: { S: phone }, donationIds: { SS: ids } } }
  };
}

test('only the second and subsequent donations trigger a text', async () => {
  const recipients: string[] = [];
  const notify = createNotifier(async (number, message) => {
    assert.match(message, /thank you/i);
    recipients.push(number);
  });

  await notify({ Records: [change('a')] });
  assert.deepEqual(recipients, []);
  await notify({ Records: [change('a', 'b'), change('a', 'b', 'c')] });
  assert.deepEqual(recipients, [phone, phone]);
});

test('publishing failures reach Lambda so it can retry the record', async () => {
  const notify = createNotifier(async () => { throw new Error('SNS unavailable'); });
  await assert.rejects(notify({ Records: [change('a', 'b')] }), /Could not publish/);
});
