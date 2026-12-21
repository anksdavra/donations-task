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
| 400 | Missing or invalid details. |
| 503 | Storage error. Retry with the same reference. |

DynamoDB stores a set of references per phone. A conditional update checks for
a duplicate and adds the reference in one write, even if two requests arrive
together. The notification Lambda reads the set size from the stream image
for that write. Reading the table later could mistakenly count a newer donation.

The API and worker write JSON logs with request or event IDs. They leave phone
numbers and payment references out of the logs.
