# Donation thank-you service

`POST /donations` records a completed donation. It does not take payment. A phone number identifies a donor for this exercise.

The first donation gets no text. The second, third and each later donation
trigger a thank-you. Reusing the same reference for the same phone is a retry.

## Run the tests

Use Node.js 22 and npm.

```sh
npm ci
npm test
```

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


## Deploy a test stack

Use the AWS SAM CLI with a configured AWS account in a region that supports
SMS. Check SMS spending limits and verify a test destination in the SNS sandbox.
Sending texts can incur charges.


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
