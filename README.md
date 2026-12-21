# Donation thank-you service

`POST /donations` records a completed donation. It does not take payment.
I assumed the caller has already checked SMS consent and supplies a stable
payment reference. A phone number identifies a donor for this exercise.

The first donation gets no text. The second, third and each later donation
trigger a thank-you. Reusing the same reference for the same phone is a retry.

## Run the tests

Use Node.js 22 and npm.

```sh
npm ci
npm test
```

This compiles the TypeScript and runs the Node test suite without AWS credentials.
The two Lambda entry points use the AWS SDK v3 included in the Node.js runtime.
The tests substitute the database write and SMS publisher.

## Request

Send JSON with an international phone number and a reference of up to 64
letters, digits, underscores or hyphens.

```json
{"phone":"+447700900123","donationId":"gift-001"}
```

| HTTP | Meaning |
| --- | --- |
| 201 | Donation recorded. SMS delivery happens separately. |
| 200 | Already recorded. No new text is queued. |
| 401 | Missing or invalid bearer token. |
| 403 | Token lacks the donations:write scope. |
| 400 | Missing or invalid details. |
| 503 | Storage error. Retry with the same reference. |

DynamoDB stores a set of references per phone. A conditional update checks for
a duplicate and adds the reference in one write, even if two requests arrive
together. The notification Lambda reads the set size from the stream image
for that write. Reading the table later could mistakenly count a newer donation.

The API and worker write JSON logs with request or event IDs. They leave phone
numbers and payment references out of the logs.

## Deploy a test stack

Use the AWS SAM CLI with a configured AWS account in a region that supports
SMS. Check SMS spending limits and verify a test destination in the SNS sandbox.
Sending texts can incur charges.

```sh
npm run build
sam validate --lint
sam deploy --guided --stack-name donations-task --capabilities CAPABILITY_IAM
```

SAM packages the compiled files under `dist/src`. Use the stack's `Endpoint`
output as the full POST URL. During guided deployment supply the HTTPS issuer
URL and audience for an existing OAuth provider (JwtIssuer and JwtAudience).
Configure the provider to issue RSA-signed access tokens with the
`donations:write` scope. API Gateway validates these before running Lambda.
The local test token only works on your machine.

For a smoke test in Postman select Bearer Token and paste the access token.
Send the example body with your own verified test number.
Repeat it unchanged, then change the reference to `gift-002`. Expect 201,
200, 201 and one text. Check both Lambda logs in CloudWatch for failures.
Remove the test stack with `sam delete --stack-name donations-task`. This
also deletes the donor table.

## Limits

- A shared or changed phone number can give the wrong count. For a real
  payment system I would use a donor ID and look up the verified contact
  details and consent separately.
- The set must fit in one DynamoDB item (400 KB). For a long donation history
  I would store individual donations and update a counter in a transaction.
- Stream delivery is at least once. A retry after SNS accepted a message can
  send a duplicate. Lambda retries a failed record up to three times. Before
  production I would add a failed-event destination and an alarm for missed texts.

## Try the API locally

After `npm ci`, run `npm start`. On macOS, use `npm start -- --copy-token` to start the server and copy the token to the clipboard in one step. The server creates a one-hour token using
a fresh key on each start. Restart to renew it. For Postman, run
`pbcopy < dist/local/token` from the repository in a second Mac terminal.
Choose Authorization → Bearer Token, paste the token and POST the example
JSON to `http://127.0.0.1:3000/donations`.

Alternatively use curl from the repository root:

```sh
for id in gift-001 gift-002 gift-002; do
  curl -i http://127.0.0.1:3000/donations \
    -H "Authorization: Bearer $(cat dist/local/token)" \
    -H 'Content-Type: application/json' \
    -d "{\"phone\":\"+447700900123\",\"donationId\":\"$id\"}"
done
```

Expect 201, 201 and 200. The server prints one SMS preview. Local mode
uses no AWS credentials and sends no real texts. Ctrl+C clears the in-memory data.
