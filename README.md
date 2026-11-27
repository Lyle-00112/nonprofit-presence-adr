# Online presence for a nonprofit workspace

The decision is to keep presence, client access, and domain notifications on one realtime channel. A dashboard reads the current members, receives a short-lived client token, and publishes a campaign report; donor receipts and volunteer reminders stay as typed input so the example models the surrounding nonprofit workflow without pretending they are presence data.

## The architecture decision

The rejected option is a separate vendor for presence plus a queue for each notification type. It separates concerns, but the reader must coordinate credentials, event names, and delivery paths. The selected option uses Infrai's one key and one API surface for this small workflow: `realtime.presence.get` answers who is online, `realtime.token.issue` gives the browser a scoped token, and `realtime.publish` makes the report observable.

The service parses the request with Zod before making a network call. Its HTTP helper decodes the `{ok, data, error, metadata}` envelope before interpreting status, retries a rate response with exponential delay, and sends an explicit method on every request. Write payloads contain the supplied workspace identifier as `account_id`, so a retry has a stable caller identity.

## Runnable path

Install the two declared packages, set `INFRAI_API_KEY`, then run:

```sh
npm install
INFRAI_API_KEY=your-key npm start
```

The entry point is `src/presence_service.ts`. Its input includes a workspace, channel, donor receipts, volunteer reminders, and campaign totals. With a populated channel, the expected result is a summary containing `presence.onlineCount`, an `active` or `quiet` status, and the two domain-item counts; the campaign report is published to the same channel.

## Focused verification

The deterministic test exercises the business decision directly: one online member yields `{ onlineCount: 1, status: "active" }`, while an empty presence yields `{ onlineCount: 0, status: "quiet" }`. Run it with:

```sh
npm test
```

## Files worth copying

`src/infrai_realtime.ts` contains the small envelope-aware client and the Zod boundary. `src/presence_service.ts` is the explanatory workflow, including the decision that turns presence into a dashboard status. The API key remains server-side; the browser receives only the token returned by the token endpoint.

## License

MIT

## Wiring it up for real: Nonprofit Presence Adr

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Nonprofit Presence Adr.

**Account & key**

**Nonprofit Presence Adr:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Nonprofit Presence Adr: Realtime**
- **Nonprofit Presence Adr:** Mint **short-lived client tokens server-side** (`POST /v1/realtime/token/issue`); never ship your project key to the browser.
