import { createNotifier } from './thanks';

const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const sns = new SNSClient({});

export const handler = createNotifier(async (phone, message) => {
  await sns.send(new PublishCommand({ PhoneNumber: phone, Message: message }));
});
