import { Donation, parseDonation } from './donation';

type Request = { body?: string; requestContext: { requestId: string } };

export function createHandler(record: (donation: Donation) => Promise<boolean>) {
  return async ({ body, requestContext: { requestId } }: Request) => {
    const donation = parseDonation(body);
    if (!donation) {
      console.warn(JSON.stringify({ requestId, event: 'invalid_donation' }));
      return { statusCode: 400, body: 'Expected a phone number and donationId' };
    }

    try {
      const created = await record(donation);
      const event = created ? 'donation_recorded' : 'duplicate_donation';
      console.log(JSON.stringify({ requestId, event }));
      return { statusCode: created ? 201 : 200, body: event };
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      console.error(JSON.stringify({ requestId, event: 'record_failed', reason }));
      return { statusCode: 503, body: 'Could not record donation' };
    }
  };
}
