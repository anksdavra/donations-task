import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notifyDonor } from '../src/thanks';

const phone = '+447700900123';

function change(...ids: string[]) {
  return {
    eventID: ids.join('-'),
    dynamodb: { NewImage: { phone: { S: phone }, donationIds: { SS: ids } } }
  };
}

test('only the second and subsequent donations trigger a text', async () => {
  const recipients: string[] = [];
  async function send(number: string, message: string) {
    assert.match(message, /thank you/i);
    recipients.push(number);
  }

  await notifyDonor(change('a'), send);
  assert.deepEqual(recipients, []);
  await notifyDonor(change('a', 'b'), send);
  await notifyDonor(change('a', 'b', 'c'), send);
  assert.deepEqual(recipients, [phone, phone]);
});

test('publishing failures reach Lambda so it can retry the record', async () => {
  const fail = async () => { throw new Error('SNS unavailable'); };
  await assert.rejects(notifyDonor(change('a', 'b'), fail), /Could not publish/);
});
