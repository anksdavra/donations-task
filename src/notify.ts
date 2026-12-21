import { Change, notifyDonor } from './thanks';

const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const sns = new SNSClient({});

async function publishSms(phone: string, message: string) {
  await sns.send(new PublishCommand({ PhoneNumber: phone, Message: message }));
}

export async function handler(event: { Records: Change[] }) {
  for (const change of event.Records) {
    await notifyDonor(change, publishSms);
  }
}
