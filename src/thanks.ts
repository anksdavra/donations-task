type Change = {
  eventID: string;
  dynamodb: { NewImage: { phone: { S: string }; donationIds: { SS: string[] } } };
};

export function createNotifier(send: (phone: string, message: string) => Promise<void>) {
  return async ({ Records }: { Records: Change[] }) => {
    for (const { eventID, dynamodb } of Records) {
      const { phone, donationIds } = dynamodb.NewImage;
      const count = donationIds.SS.length;
      if (count < 2) continue;

      try {
        await send(phone.S, 'Thank you for donating again and supporting our work!');
        console.log(JSON.stringify({ eventID, count, event: 'sms_published' }));
      } catch (error) {
        const reason = error instanceof Error ? error.name : 'UnknownError';
        console.error(JSON.stringify({ eventID, event: 'sms_failed', reason }));
        throw new Error('Could not publish thank-you SMS');
      }
    }
  };
}
