# Notification channels for new order requests (email plus Viber or an alternative)

Raw report of `rpi:tech-researcher`, run on 2026-12-06 after the client call (Q-22: "email and Viber to the company owner"). Saved as evidence for `research.md` §7.2 and requirements FR-127, INT-007 and Q-26. Facts are tagged [F], judgement [J], unknown [U]. All sources accessed 2026-12-06.

## Summary
- **Viber is not practical for this shop.** There are only two official ways for a backend to message one person on Viber, and both are commercial. A Viber bot costs about €100 a month, needs Viber's approval, and the owner must subscribe to it first. Viber Business Messages has a minimum of €115 a month per sender. At about 43 notifications a month, that is roughly €2.50–3 per notification.
- **A free Viber route exists, but it is fragile.** A private Viber Channel can be posted to through the Channels Post API. It has no stated fee and no delivery receipts, and it is UNVERIFIED whether this fits Viber's terms or whether the owner even gets a push. It is worth a 1-hour spike, not a commitment.
- **Recommendation: email with the full details, plus SMS with no personal data (only the request number, item count, total and an admin link).** SMS lands in the phone's normal Messages app, so the owner installs and learns nothing new. It costs about €5–15 a month, the provider can be in the EU, and delivery reports let the admin show "notification failed".
- Pushover is a close second. It costs $4.99 once, has an "alarm until acknowledged" mode and the best way to tell whether the owner actually saw it, but its servers are in the US and the owner must install an app.

---

## Q1. Viber: how a backend can message one Viber user (late 2026)

### (a) Viber Bot API / Chatbots
- [F] Since 5 Feb 2024, new Viber bots can only be created on commercial terms. You apply to Rakuten Viber or a verified partner. ([1] Viber REST Bot API docs; [5] SleekFlow, modified 2026-10-30)
- [F] New bots have a maintenance fee of **€100 per bot per month**, unless a signed addendum says otherwise. ([2] Viber Help "Bot commercial model", via search snippet; [4] respond.io, modified 2026-08-25; [5])
- [U] One aggregator reportedly cites €115. I could not fetch Viber's help pages (HTTP 403), so the exact current fee is UNVERIFIED. [2][3]
- [F] Messages the bot starts are billed on top of the fee, priced by the recipient's country code. Replies within the 24-hour session after the user writes are included. [4][5]
- [U] The Serbia rate for bot-initiated messages: UNVERIFIED (not found).
- [F] Viber must approve the bot, and approval isn't guaranteed. [5]
- [F] **The owner must subscribe first.** "Sending a message to a user will be possible only after the user has subscribed to the bot." The user's first message to the bot subscribes them. Otherwise only one welcome message is allowed after `conversation_started`. [1]
- [J] An individual or micro-company can in principle apply. In practice it means a commercial contract, about €1,200 a year and an approval wait, all for about 40 messages a month. Not proportionate.

### (b) Viber Business Messages through partners
- [F] Viber charges only for delivered messages. [6]
- [F] Infobip's terms:
  - Minimum fee: **€115 per active sender per month** for all destinations except a listed group (Serbia isn't in it; that group pays €175).
  - Serbia transactional message: **€0.007** (average).
  - Viber charges no monthly fee for the first calendar month after the business registers. [7]
- [F] A reseller (SMSBAT) lists Serbia at about €0.0060 per transactional message, with a €115 monthly minimum. [8] (search snippet only)
- [F] Sender registration time, as quoted by partners:
  - BulkGate: 7 business days. [9]
  - Dexatel: 3–7 business days. [10]
  - Yespo: 7–30 days. [11]
- [F] Transactional messages must use approved templates from 1 July 2026. SleekFlow cites a Viber announcement dated 20 May 2026. [5]
- [U] Whether onboarding needs a registered company with documents is UNVERIFIED. Partners usually ask for this.
- [U] A Serbian local Viber partner with RSD pricing was not found. UNVERIFIED.
- [J] Cost at 43 messages a month is about **€115 a month** (the minimum dominates), or about €1,380 a year. Paperwork is 1–4 weeks. Only worth it if the client later wants Viber messages to customers, such as order confirmations.

### (c) Other official Viber routes
- [F] **Channels Post API.** Only a channel super admin can get the token, from Channel info under "Developer Tools", on Viber 17.7 or later. The API returns status codes (0 = ok, 12 = tooManyRequests, and so on). **Posts made through the API don't trigger webhook callbacks.** The docs state no fees or commercial terms. [12]
- [F] Private channels exist. They aren't searchable, and people join only through an invite link the super admin controls. [13] (help-centre snippets)
- [J] Problems with using a channel as a one-recipient notifier:
  - The poster is the super admin, so posting from the owner's own account probably won't notify the owner. A second Viber account (for example, a shop SIM) would have to be super admin, with the owner as a member.
  - The token is tied to a personal Viber account.
  - There are no delivery receipts.
  - It is UNVERIFIED whether this use fits Viber's terms.
  - Viber can change the feature without notice.
- [F] Viber's privacy policy doesn't list bots, channels, communities or business accounts as end-to-end encrypted. It also says channel and community posts may be publicly searchable. [14]
- [U] Viber Communities have no send API for this use. Viber e-commerce plugins or webhooks for one-recipient alerts: none found. UNVERIFIED.

---

## Q2. Alternatives: cost and setup effort

| Channel | Facts | Monthly cost at ~43 msgs |
|---|---|---|
| **Telegram bot** | [F] Messaging users is free. Limits: about 1 msg/s per chat and about 30 msgs/s for broadcast. [15] Bot API 10.5 (2026-11-22). Errors return `ok:false` with `description` and `error_code`. [16] [U] That a bot can only message users who pressed Start is widely known but was not confirmed in the docs I read. UNVERIFIED. | €0 |
| **WhatsApp Cloud API** | [F] Per-message pricing since 1 Jul 2025. Utility templates are charged when delivered. Serbia is in "Rest of Central & Eastern Europe". Utility messages inside an open 24-hour window are billable from 1 Oct 2026. [18] [F] Utility rate for that region: **$0.02438**, effective 1 Oct 2026. [19] [F] New business portfolios start at 250 unique users per 24 hours, which is irrelevant here. [22] [U] Setup needs a Meta business portfolio, a developer app, a phone number not used in the WhatsApp app, a utility template approved by Meta, a permanent system-user token and a payment method. Standard, but not re-verified this session. | about $1.05 |
| **SMS (EU/intl gateway)** | [F] BudgetSMS per SMS to Serbia: Yettel €0.102, A1 €0.103, mt:s €0.313. Prepaid, with push and pull delivery reports. Alphanumeric sender without registration, with optional whitelisting (about 16 days). [24] [F] Twilio: $0.4098 per segment. [23] [F] BulkGate registered Serbian text sender: 4 business weeks, €10 activation plus €10 a month (national traffic). [25] [U] RSD prices from Serbian domestic SMS providers were not found. UNVERIFIED. | €4.4 (Yettel/A1) to €13.5 (mt:s), plus optional €10 sender ID |
| **Pushover** | [F] $4.99 one-time per platform. 10,000 messages a month free. 30-day trial. [26] Emergency priority repeats the alert every ≥30 s for up to 3 h until acknowledged. A receipt API and an acknowledgement callback exist. [27] | about €0 (one-time $4.99) |
| **ntfy** | [F] Open source (Apache 2.0 / GPLv2). Self-hostable. Android and iOS apps. Paid ntfy.sh plans start at $5 a month. Free tier limits aren't stated on the page. [29] [F] A self-hosted server needs to forward a poll request to ntfy.sh for instant iOS push. That request carries only the message ID and a hash of the topic URL, not the content. Self-hosted servers are open by default, so set `deny-all` plus access control. [30] | €0 self-hosted (needs a VPS) or $5 hosted |
| **Email-to-SMS** | [F] No operator gateway for Serbian networks was found. Commercial ones exist (CM.com, seven.io), but their Serbian routes are unverified. [31] | UNVERIFIED |

- [J] Developer setup time (judgement):
  - Telegram: 2–3 h
  - Pushover: 2–3 h
  - ntfy on ntfy.sh: 2–3 h; self-hosted: 4–6 h
  - SMS with delivery-report webhook: 3–5 h
  - WhatsApp Cloud API: 6–12 h (Meta business setup, template approval, token handling)
  - Viber Business Messages: 6–10 h plus partner paperwork
  - Viber bot: 4–6 h plus an approval wait of unknown length

---

## Q3. Data protection per channel

| Channel | Where content goes | Data leaves the EU or Serbia? | Name in privacy notice if personal data is sent |
|---|---|---|---|
| Viber (any route) | [F] Controller contact is Viber Media S.à r.l. in Luxembourg. Data may be processed "including in the United States, Asia, Europe, Russia, Australia and Brazil". Undelivered messages are deleted after 14 days. [14] For Business Messages, the partner (for example Infobip) also handles it. | **Yes, possibly** | Yes: Viber and the partner |
| Telegram | [F] Telegram is the controller and sits outside the EEA. Users who signed up from the EEA or UK have data stored in the Netherlands. Only secret chats are end-to-end encrypted. [17] [U] Where a Serbian-registered owner's data is stored: UNVERIFIED (Serbia isn't in the EEA). | **Likely yes** | Yes |
| WhatsApp Cloud API | [F] Stored in the US by default. An optional "local storage" setting keeps data at rest in a chosen region (EU listed). Maximum retention is 30 days. [20][21] | Yes by default; at rest can be EU with local storage | Yes: Meta |
| SMS | Gateway plus the Serbian mobile operator. SMS is plain text. [J] Where the gateway stores data depends on the provider. Check its data processing agreement. | Depends on provider | Yes: the gateway |
| Pushover | [F] US servers; Vultr and Cloudflare as vendors. Messages are deleted once delivery is confirmed (after 21 days if not). Standard contractual clauses (SCCs) are used. Apple and Google are listed as sub-processors. [28] | **Yes (US)** | Yes |
| ntfy self-hosted in the EU | [F] Content stays on your server. iOS forwards only the message ID to ntfy.sh. [30] [U] Whether the Android Play-store version uses Google's push service (Firebase) for self-hosted servers: UNVERIFIED. | No (content) | Only your hosting provider, which is already a processor |

**Is a minimal message practical?**
- [J] **Yes, it is the best approach.** An example: "PREGMAT: nova porudžbina #1043 – 3 stavke, 18.400 RSD. Detalji: <admin link>". It contains no customer name, phone or address, so it carries no customer personal data. That takes the second channel out of the "customer data processor" question. The owner's own phone number is still shared with the provider, which is the owner's own choice. The full details go only by email, through an EU email provider, which is the one processor to name.
- [J] Trade-off: the owner can't tap "call customer" straight from the notification. They must open the email or the admin. With a basic-skills owner, the email is the realistic place to read details. Most phones also show email notifications, so the SMS mainly acts as a "you have a new order" alarm.
- [U] **Risk:** the admin link only works smoothly if the owner stays logged in to Payload on the phone. I did not verify Payload's default session length this session. Spike it.
- [U] Serbian ZZPL rules for transfers to the US (Pushover, Meta default storage) and the Commissioner's standard clauses: UNVERIFIED. Ask a lawyer if full personal data would ever go to a US service.

---

## Q4. Reliability and detecting failed delivery

| Channel | What the backend can detect |
|---|---|
| Viber bot | [F] `send_message` returns status codes, for example 6 receiverNotSubscribed, 12 tooManyRequests, 24 noBalance. Webhooks report `delivered` and `failed` events. Viber retries delivery for up to 14 days. [1] |
| Viber Business Messages | [F] You pay only for delivered messages. [6] [U] Partner delivery-report details are UNVERIFIED for Infobip specifically. |
| Viber Channel post | [F] Only a status code on the post request. Posts trigger no callbacks. [12] It is impossible to know whether the owner got it. |
| Telegram | [F] The request either succeeds or fails, with HTTP 429 on rate limits. [15][16] [U] No delivery or read receipts were found in the docs. |
| WhatsApp | [F] Billing happens on delivery. [18] [U] Status webhooks (sent, delivered, read, failed) are standard but were not re-verified this session. |
| SMS | [F] Delivery reports by push or pull (BudgetSMS). [24] Twilio charges $0.001 for messages that end as failed. [23] |
| Pushover | [F] HTTP 200 means queued. A 4xx means don't retry. A 5xx or no reply means retry after ≥5 s. Emergency priority provides a **receipt and acknowledgement callback**, which is the only channel here that confirms the owner actually saw it. [27] |
| ntfy | [U] The send request returns an HTTP response. Delivery receipts are not documented. UNVERIFIED. |

- [J] **Patterns to choose from in planning:**
  - Store the order first, so a failed notification never loses an order.
  - Record each notification attempt per channel with a status (pending, sent, delivered, failed) and retry with growing delays.
  - Show the status in the admin with a "Pošalji ponovo" (send again) button.
  - Optionally, send a reminder if an order stays "new" for X hours.
  - [U] Whether Payload's built-in job queue fits this needs checking in the planning phase.

---

## Q5. Comparison and recommendation

Email with full details is assumed as the baseline in every row. The table compares the **second channel** only.

| Option | Dev setup (h, judgement) | Monthly cost | Customer data leaves the EU? (minimal message) | Owner effort |
|---|---|---|---|---|
| Viber Business Messages | 6–10 h plus 1–4 weeks paperwork | about €115 | No customer data; Viber processes worldwide | None (Viber already installed) |
| Viber bot | 4–6 h plus approval | about €100 plus per message | Same | Subscribe once |
| Viber private channel (hack) | 3–4 h plus spike | €0 | Same | Join by link; needs a 2nd Viber account |
| Telegram bot | 2–3 h | €0 | No customer data; Telegram outside the EEA | Install Telegram, press Start |
| WhatsApp Cloud API | 6–12 h | about $1 | No customer data; US default, EU storage option | Needs WhatsApp |
| **SMS via EU gateway** | **3–5 h** | **€4–14 (+€10 optional sender ID)** | **No customer data; EU gateway possible** | **None** |
| Pushover | 2–3 h | $4.99 once | No customer data; US servers | Install app, log in |
| ntfy self-hosted (EU VPS) | 4–6 h | €0 extra if a VPS exists | No | Install app, subscribe |

**Weighted scores (1–5).** Weights: owner effort 30%, cost 20%, data protection 20%, reliability and failure detection 20%, developer effort 10%. Owner effort is weighted highest because the project rules say every client-facing choice should favour simplicity.

| Option | Owner | Cost | Data | Reliability | Dev | **Total** |
|---|---|---|---|---|---|---|
| **SMS (EU gateway)** | 5 | 3 | 4 | 4 | 4 | **4.10** |
| Pushover | 3 | 5 | 3 | 5 | 5 | 4.00 |
| ntfy self-hosted | 3 | 5 | 5 | 3 | 3 | 3.80 |
| Telegram | 3 | 5 | 2 | 3 | 5 | 3.40 |
| WhatsApp Cloud API | 3 | 4 | 3 | 5* | 1 | 3.40 |
| Viber Business Messages | 5 | 1 | 3 | 4 | 2 | 3.30 |
| Viber channel hack | 4 | 5 | 2 | 1 | 3 | 3.10 |
| Viber bot | 4 | 1 | 2 | 4 | 2 | 2.80 |

*WhatsApp's reliability score assumes status webhooks (UNVERIFIED this session).

**Plainly:** Viber is **not practical** for a one-person shop at 5–10 requests a week. The cheapest official route costs at least €100–115 a month. The free channel route has no delivery receipts and an unverified terms status. **The closest equivalent is an SMS** that lands in the phone's normal Messages app, needs no account, and comes with delivery reports.

### Recommendation
Use **email with the full order details** (through an EU-based email provider) plus **SMS without customer data** through an EU gateway that offers delivery-report webhooks. Show the notification status and a resend button in the admin.
- Ask which mobile operator the owner uses. mt:s costs about 3× more per SMS than Yettel or A1. [24]
- [J] Serbian diacritics probably push an SMS into the shorter Unicode format (about 70 characters per segment), which raises cost. Keep the SMS short. UNVERIFIED per provider.

### When I'd choose differently
- **The client insists on Viber and accepts about €115 a month:** use Viber Business Messages through a partner. It is especially worth it if Viber order confirmations to customers are planned later.
- **The owner is happy to install one app and wants an alarm that repeats until acknowledged:** use Pushover, with a minimal message.
- **A VPS is chosen for hosting and zero data leaving the EU matters most:** use ntfy self-hosted.
- **The owner already uses Telegram daily:** a Telegram bot, which is free and the fastest to build.
- **The owner lives in WhatsApp and the client wants a chat app:** the WhatsApp Cloud API, for about $1 a month but the heaviest setup.

---

## Spikes recommended before committing
1. **Viber private channel (1 h).** Does a post made through the API raise a push notification on a member's phone, and do Viber's terms allow this use? It only matters if the client strongly wants Viber at €0.
2. **SMS provider check (1–2 h).** Send test SMS to the owner's operator. Confirm the delivery-report webhook, the sender ID shown without registration, how diacritics are encoded, and the provider's data processing agreement and data location.
3. **Payload admin on the owner's phone (1 h).** Does tapping the link open the order directly, and how long does the login last? This decides whether the minimal-message flow works for a basic-skills owner.
4. **If Pushover or ntfy is chosen:** test on the owner's actual phone. Some Android brands' battery optimisation can delay push apps (UNVERIFIED for any specific phone).

---

## Sources
All accessed 2026-12-06. Publish or update dates are given where the page shows one.
1. Viber REST Bot API docs — https://developers.viber.com/docs/api/rest-bot-api/
2. Viber Help, "Bot commercial model" (fetch returned 403; content via search snippet) — https://help.viber.com/hc/articles/15247629658525-Bot-commercial-model
3. Viber Help, chatbot commercial model FAQ (403) — https://help.viber.com/hc/en-us/articles/15383950711197
4. respond.io, Viber bot pricing (published 2024-02-24, modified 2026-08-25) — https://respond.io/blog/viber-bot-pricing
5. SleekFlow, Viber API 2026 (modified 2026-10-30) — https://sleekflow.io/blog/viber-api
6. Viber for Business, Business Messages — https://forbusiness.viber.com/en/business-messages
7. Infobip, Viber pricing — https://infobip.com/viber-business/pricing
8. SMSBAT, Viber Business Messages Serbia (search snippet) — https://smsbat.com/cs/pricing/viber-business-messages/serbia/
9. BulkGate, Viber sender registration (snippet) — https://help.bulkgate.com/docs/en/sender-registration-viber.html
10. Dexatel, Viber pricing (snippet) — https://dexatel.com/pricing/viber
11. Yespo, Viber prices (snippet) — https://yespo.io/viber-prices
12. Viber Channels Post API (docs v7.3.0) — https://developers.viber.com/docs/tools/channels-post-api/
13. Viber Help, Channels vs Communities vs Groups and Channels admin knowledge base (snippets) — https://help.viber.com/hc/en-us/articles/9412733574173 and https://help.viber.com/hc/en-us/articles/9357329461917
14. Viber Privacy Policy (last updated 2026-09-23) — https://www.viber.com/en/terms/viber-privacy-policy/
15. Telegram Bots FAQ — https://core.telegram.org/bots/faq
16. Telegram Bot API (v10.5, 2026-11-22) — https://core.telegram.org/bots/api
17. Telegram Privacy Policy — https://telegram.org/privacy
18. Meta, WhatsApp Business Platform pricing — https://developers.facebook.com/docs/whatsapp/pricing
19. SleekFlow, WhatsApp rate table (effective 2026-10-01) — https://help.sleekflow.io/en_US/whatsapp/pricing
20. Meta, WhatsApp Cloud API local storage (snippet) — https://developers.facebook.com/documentation/business-messaging/whatsapp/local-storage/
21. Meta, WhatsApp data privacy and security (snippet) — https://developers.facebook.com/documentation/business-messaging/whatsapp/data-privacy-and-security
22. Meta, WhatsApp messaging limits (snippet) — https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits
23. Twilio, SMS pricing Serbia — https://www.twilio.com/en-us/sms/pricing/rs
24. BudgetSMS, SMS gateway pricing Serbia — https://www.budgetsms.net/sms-gateway-pricing/rs/serbia/
25. BulkGate, text sender registration Serbia — https://www.bulkgate.com/en/helpdesk/sms/text-sender-registration-serbia/
26. Pushover pricing — https://pushover.net/pricing
27. Pushover API — https://pushover.net/api
28. Pushover privacy policy — https://pushover.net/privacy
29. ntfy.sh — https://ntfy.sh/
30. ntfy configuration docs — https://docs.ntfy.sh/config/
31. CM.com, Mail-SMS (snippet) — https://www.cm.com/en-dk/sms/mail-sms/
