export function thankYouMessage(count: number): string | undefined {
  if (count < 2) return;
  return 'Thank you for donating again and supporting our work!';
}

export type Change = {
  eventID: string;
  dynamodb: { NewImage: { phone: { S: string }; donationIds: { SS: string[] } } };
};

type Send = (phone: string, message: string) => Promise<void>;

export async function notifyDonor(change: Change, send: Send) {
  const { eventID, dynamodb } = change;
  const { phone, donationIds } = dynamodb.NewImage;
  const count = donationIds.SS.length;
  const message = thankYouMessage(count);
  if (!message) return;

  try {
    await send(phone.S, message);
    console.log(JSON.stringify({ eventID, count, event: 'sms_published' }));
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'UnknownError';
    console.error(JSON.stringify({ eventID, event: 'sms_failed', reason }));
    throw new Error('Could not publish thank-you SMS');
  }
}
