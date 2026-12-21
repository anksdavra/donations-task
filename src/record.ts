import { createHandler } from './api';

// Provided by the Node.js Lambda runtime.
const { DynamoDBClient, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const db = new DynamoDBClient({});

export const handler = createHandler(async ({ phone, donationId }) => {
  try {
    await db.send(new UpdateItemCommand({
      TableName: process.env.TABLE_NAME,
      Key: { phone: { S: phone } },
      UpdateExpression: 'ADD donationIds :ids',
      ConditionExpression: 'NOT contains(donationIds, :id)',
      ExpressionAttributeValues: {
        ':ids': { SS: [donationId] },
        ':id': { S: donationId }
      }
    }));
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
      return false;
    }
    throw error;
  }
});
