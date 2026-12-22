# socialmate-mcp

<p align="center">
  <img src="https://raw.githubusercontent.com/micbwilliam/n8n-nodes-socialmate/main/assets/logo.png" width="96" alt="SocialMate" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/socialmate-mcp"><img src="https://img.shields.io/npm/v/socialmate-mcp.svg?color=2563eb" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/socialmate-mcp"><img src="https://img.shields.io/npm/dm/socialmate-mcp.svg?color=2563eb" alt="npm downloads" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/socialmate-mcp.svg" alt="license" /></a>
  <img src="https://img.shields.io/node/v/socialmate-mcp.svg" alt="node version" />
  <a href="https://glama.ai/mcp/servers/micbwilliam/socialmate-mcp"><img src="https://glama.ai/mcp/servers/micbwilliam/socialmate-mcp/badges/score.svg" alt="micbwilliam/socialmate-mcp MCP server" /></a>
</p>

<p align="center"><strong>Give your AI a WhatsApp.</strong></p>

**SocialMate — self-hosted WhatsApp API & automation server.** `socialmate-mcp` is its MCP
server: open source (MIT), listed in the [official MCP Registry](https://registry.modelcontextprotocol.io/)
as `io.github.micbwilliam/socialmate-mcp` and on [Glama](https://glama.ai/mcp/servers/micbwilliam/socialmate-mcp).

A native **[Model Context Protocol](https://modelcontextprotocol.io)** server for
**[SocialMate](https://socialmate.app)**, the self-hosted WhatsApp API & automation server (desktop app,
or headless on your own VPS/Docker, managed from a browser at `/admin`). Point
**Claude Desktop, Cursor, Cline** or any MCP client at it and your agent can send and read WhatsApp
messages, look up contacts, manage groups, queue a paced batch of personalised messages, recall whole conversations, **look at the
photos people send**, remember who it's talking to and what media said, check anti-ban headroom, and
supervise SocialMate's built-in **Claude Agent** (Pro) —
**68 tools**, all on your own machine and your own number.

> **This server doesn't add an AI — it gives *your* AI a WhatsApp.** (SocialMate Pro also has its own
> built-in WhatsApp agent; the `whatsapp_agent_*` tools let yours supervise it.) This server is a thin
> translator over SocialMate's local REST API: every tool call runs through the app's real
> **auth → scope → tier-gate → anti-ban → audit** pipeline, so nothing here can bypass a limit and
> the app stays the single source of truth.

> **Unofficial.** SocialMate connects your existing number as a WhatsApp linked device (built on
> Baileys). It is not affiliated with WhatsApp or Meta. Its pacing and warm-up lower the risk of a
> restriction; no tool is ban-proof. Use a secondary number and message people who expect to hear from you.

- **Guide:** https://socialmate.app/docs/mcp-server
- **Landing page:** https://socialmate.app/whatsapp-mcp-server
- **The app:** https://socialmate.app
- **n8n node:** [`n8n-nodes-socialmate`](https://www.npmjs.com/package/n8n-nodes-socialmate) ([GitHub](https://github.com/micbwilliam/n8n-nodes-socialmate)) — the same operations as n8n AI-Agent tools
- **Building for clients?** Install SocialMate on each client's own machine and connect your product through MCP, the API and webhooks — see https://socialmate.app/build-on-socialmate/

## Try it on Glama

The [Glama listing](https://glama.ai/mcp/servers/micbwilliam/socialmate-mcp) lets you browse all the
server's tools and check its quality score before you install, and you can poke at it in the
[MCP Inspector](https://glama.ai/mcp/inspector). The tools need a running SocialMate server to do anything real.

---

## Requirements

- **SocialMate running** — either the **desktop app** or a **headless VPS/Docker** install. Point
  `SOCIALMATE_BASE_URL` at whichever you run; the tools are identical.
- An **API key** from the app — the quickest route is **API & Integrations → MCP → "Create key &
  copy config"**. Its scope (read / send / admin) and your license tier decide which tools work.
- **Its local API running.** Creating a key (or using "Create key & copy config") turns the local
  API on for you. If the tools still don't appear, or every call fails, check that **API &
  Integrations** shows the API running — the MCP server starts fine either way, then has nothing to
  talk to. On startup it checks the app's `/health` and, if nothing answers, logs
  `SocialMate API not reachable at …` to your MCP client's server log (stderr).
- **Node.js ≥ 18.17** (only to run `npx` — there is nothing to install globally; `npx` fetches this
  package on first run).

## Quickstart — Claude Desktop, Cursor, Cline

Add SocialMate to your `claude_desktop_config.json` (the app shows this snippet, with your real URL
already filled in, under **API & Integrations → MCP**):

```json
{
  "mcpServers": {
    "socialmate": {
      "command": "npx",
      "args": ["-y", "socialmate-mcp"],
      "env": {
        "SOCIALMATE_API_KEY": "sm_paste_your_api_key_here",
        "SOCIALMATE_BASE_URL": "http://127.0.0.1:3456"
      }
    }
  }
}
```

The fastest way to get it is **API & Integrations → MCP → "Create key & copy config"**, which mints
a key and copies this config with the key already filled in. If you paste the snippet as-is, the
server still starts, but every tool call answers that the key is still the placeholder and where
to create a real one — so you see it right in the chat.

Restart Claude Desktop and the WhatsApp tools appear. **Cursor, Cline, Goose** and any other MCP
client use the same `command` / `args` / `env` — drop it into their MCP config the same way.

> Keep the **`-y`**. Without it `npx` can stop to ask you to confirm the install — inside a stdio MCP
> client, where there is no terminal to answer it, so the server just never starts.

## Quickstart — Claude Code

Same server, one command:

```bash
claude mcp add socialmate \
  --env SOCIALMATE_API_KEY=sm_paste_your_api_key_here \
  --env SOCIALMATE_BASE_URL=http://127.0.0.1:3456 \
  -- npx -y socialmate-mcp
```

Then `claude mcp list` to confirm it connected. Ask it to call `whatsapp_get_capabilities` first —
that tells the agent its tier, scope and feature flags, so it knows what it's allowed to do before
it tries.

### Environment variables

| Variable | Required | Default | What it is |
|---|:---:|---|---|
| `SOCIALMATE_API_KEY` | ✅ | — | An API key from the app → API & Integrations. |
| `SOCIALMATE_BASE_URL` | | `http://127.0.0.1:3456` | The app's API — a desktop app or a headless VPS. For an agent on another machine: a **headless server (3.0+)** uses its **public address** — the one the console puts in "Create key & copy config" when you pick **Public address** (no tunnel or Pro needed); the **desktop app** listens only on this computer, so use its tunnel — the free tunnel works but its address changes when the app restarts, the **Pro named tunnel** keeps a fixed one. On a VPS (a datacenter IP) you can route an account through your own residential/mobile proxy (Pro) to keep a residential IP. |

## What your agent can do — 68 tools

All namespaced `whatsapp_*`; the model picks the right one from its description.

| Area | Tools |
|---|---|
| **Messaging** | `send_message` (with `reply_to` to quote; links get a preview card) · `send_media` · `send_poll` · `get_poll_results` · `send_location` · `send_contact` · `send_event` (a WhatsApp event invite — not `agent_send_event`; times in ms, no past start, none over a year ahead) · `send_product` (a product card from your own WhatsApp Business catalog) — every send inherits the chat's disappearing-message timer |
| **Fix what you sent (Pro)** | `edit_message` (your own text, within 15 min, max 3 edits, same chat) · `delete_message` (delete for everyone, your own, within 48 h, same chat) · `pin_message` (24 h / 7 d / 30 d, or unpin; unpin refused while paused or banned) — signal lane: no send budget, no risk impact |
| **Conversational signals** | `react_message` (`emoji: ""` removes) · `mark_read` · `send_typing` — free on every tier; they consume no send budget and don't raise the risk score |
| **Memory & reading** | `get_ai_context` (role-mapped memory feed) · `search_messages` · `fetch_new_messages` (poll cursor) — Pro · `list_chats` (every tier) |
| **Vision (see what people send)** | `list_media` (`has_context: false` = "what haven't I looked at yet?") · `get_media` — returns the image **as an MCP image block**, so your model can actually look at it · `set_media_context` — save what you saw, so it's never analyzed twice |
| **Agent Memory (write, Pro)** | `update_contact` (save a name/notes/tags you learned) · `set_media_context` — SocialMate **stores** what your agent learned, it never generates it |
| **Contacts** | `list_contacts` · `get_contact` · `get_contact_whatsapp_profile` (their WhatsApp "about" and business profile, asked live — every tier; stored contacts or existing chats only, cached 24 h, 20 fresh lookups/min) |
| **Statuses (stories)** | `list_statuses` — what contacts posted to WhatsApp Status; read-only (never marks one viewed). Free: last 24 h · Pro: 30 days |
| **Groups** | `list_groups` · `get_group` · `create_group` · `update_group_participants` · `set_group_subject` · `set_group_description` · `get_group_invite` · `leave_group` |
| **Queue & batches (Pro)** | `queue_import` — for people **already waiting on you**: one `{{field}}` template + up to 5000 rows, each row becoming one *individual, personalised* message paced by anti-ban · `queue_message` (one, scheduled, at an exact ISO-8601 time with a timezone) · `cancel_queued` · `retry_queued` · `cancel_batch` · `retry_batch` · `pause_queue` · `resume_queue` |
| **Queue status (every tier)** | `queue_status` · `list_queue` · `list_batches` — reads, so a Free agent can still see what is pending |
| **Sync & status** | `trigger_sync` · `sync_status` · `get_antiban_status` · `get_capabilities` · `list_accounts` |
| **Agent (Pro)** — supervise SocialMate's built-in Claude Agent | `agent_list` · `agent_get` (its setup, including its **goal** — sell, book, lead, support, confirm or custom: the finish line it leads each chat toward) · `agent_pause` · `agent_resume` · `agent_usage` · `agent_usage_summary` · `agent_list_approvals` · `agent_decide_approval` · `agent_list_handoffs` · `agent_take_over` · `agent_release` · `agent_reply` (a human reply, sent as you, that keeps the agent out of that chat) · `agent_send_event` (start an event job — order update, booking reminder… — for a customer from your own records) · `agent_list_knowledge` · `agent_add_knowledge` · `agent_get_business_profile` (what the agent knows about the business, each fact with its source) · `agent_business_profile_versions` |

Account-scoped tools take an optional `account_id`; with a single-account key it's **auto-resolved**.
A good first call is `whatsapp_get_capabilities` — it tells the agent its tier, scope and feature
flags so it knows what it's allowed to do before it tries.

<sub>The table lists 67. The 68th is `whatsapp_get_conversation`, a **deprecated alias** of
`whatsapp_get_ai_context` — still served so existing agents don't break, but not worth teaching a new
one.</sub>

**SocialMate's own agent — the Claude Agent.** The `whatsapp_agent_*` tools supervise the WhatsApp AI agent
built into the SocialMate app (Pro). It is built on Anthropic's Claude Agent SDK; the model is the owner's choice. With these tools you can pause it, answer what it is holding for approval, take a chat over and
reply as yourself, hand it back, feed it a business event or a fact, and read the business profile it
answers from. The agent itself — its AI
provider, persona, jobs and autonomy — is created and configured in the SocialMate app, not over MCP.

**The vision loop.** `list_media` (`has_context: false`) → `get_media` (the item comes back as a real
image content block your vision model can see) → `set_media_context` (cache the description). After
that the photo rides along already described inside `get_ai_context`, and is never analyzed again.
`get_media` returns the **thumbnail** — enough to see what a photo *is*, bounded in size; the
full-resolution bytes stay on the HTTP API on purpose (see below).

**Batch sending is off by default.** `queue_import` returns `403 bulk_import_disabled` (the wire code
is unchanged) until the user switches it on in the app (**Settings → Advanced → "Enable batch
sending"**). SocialMate is **not a broadcast tool** — it is for managing your own conversations, with
people who are already waiting on you. Every batch item is an individual, personalised message paced
by the anti-ban engine; identical text to many contacts is blocked by the duplicate guard. When the
gate is closed the server tells the agent to *ask*, rather than to loop `send_message` — which is the
pattern that gets numbers banned.

> **Deliberately not exposed:** API-key management, webhook wiring, the per-account proxy, media
> *writes* (force-download / delete / cleanup), the **raw media file**, and the native agent's
> **setup** (creating, configuring or deleting an agent, AI provider keys, senses, the WordPress
> pairing) — an agent minting keys, rewiring delivery, re-routing traffic, deleting files, rewriting
> another agent's instructions, or pulling a 15 MB blob into its context is a footgun. Do those in the app, or over the HTTP API / n8n. The full list, with a reason per endpoint,
> is the `NOT_EXPOSED` allowlist in [`contract.test.mjs`](contract.test.mjs) — a new app endpoint
> fails the build until it is either given a tool or deliberately skipped there.

## 🧠 A seed prompt that makes the agent behave like a human

The server ships a **native MCP prompt** — `socialmate_human_agent` — so any client that
supports `prompts/list` (Claude Desktop, Cursor, …) can load it as a system prompt. No
copy-paste.

It teaches the human reply cadence (*mark read → recall the thread → show typing → react or
reply*), the whole tool inventory and when **not** to use each, the tier + anti-ban error
contract (`402`, blocked sends, `queueable:false`, `signal_rate_limit`), the things the agent
genuinely **cannot** do (no edit/delete/forward; it can't see the contact typing; buttons are
deprecated — send a poll), and the consent and honesty rules.

Fill it in with your business:

| Argument | Example |
|---|---|
| `business_name` | `Northwind Coffee` |
| `business_description` | `specialty coffee roastery in Cairo` |
| `agent_name` | `Nora` |
| `agent_role` | `front-desk support` |
| `tone` | `warm, concise, never salesy` |
| `business_hours` | `Sun–Thu, 9:00–17:00 Cairo time` |
| `escalation_procedure` | `tagging @ops in Slack and telling the customer a colleague will follow up` |
| `scope_boundaries` | `orders, opening hours and the menu` |
| `additional_rules` | anything extra |

You don't need to copy it — the server serves it natively. The canonical text (and the n8n
variant) is published at **https://socialmate.app/docs/ai-agent-prompt**.

Reactions, read receipts and the typing indicator are **free on every tier** and consume no
send budget — an agent can behave like a human without spending its message allowance.

## 📥 Reacting to incoming messages

This is the one thing to know about MCP. **MCP is request/response — it has no inbound push.** The
server can't notify Claude/Cursor that a WhatsApp message just arrived; a client only acts when you
ask it to. Two ways to make an agent react to messages *as they arrive*:

1. **Poll (pure MCP)** — call `whatsapp_fetch_new_messages` on a loop, passing the newest `timestamp`
   you've seen as `since` to get only what's new. Requires Pro (it reads synced history).
2. **Event-driven (bridge)** — start the loop from n8n's **SocialMate Trigger** (`message.received`)
   or a **webhook** to your own code, then let the agent act back through these tools. Works on Free
   too (the `message.received` webhook is a Free event) — within Free's webhook quota: 2 endpoints,
   with deliveries counted **per endpoint** against **100 per UTC day**. A `message.received` /
   `message.sent` event is dropped when delivering it would push the day's count past 100 (with 2
   endpoints, an event needs 2 free deliveries); the count resets at 00:00 UTC. Pro has no daily cap.

For a desktop assistant you drive by hand, MCP alone is perfect. For an unattended auto-responder,
use the bridge.

### Did it land? — delivery receipts

Every message row returned by `whatsapp_fetch_new_messages` and `whatsapp_search_messages` carries a
**`status`**: `pending` → `sent` → `delivered` (it reached their phone) → `read` (they opened it). So
an agent can check whether something it sent actually landed by re-reading the row — it never has to
ask a human. Note that a **send** returns `status: "sent"`, which only means *handed to WhatsApp*; it
is not proof of arrival.

To be *told* the moment it lands, subscribe to the two receipt webhooks (**Pro**) — like every other
event, they arrive through the n8n **SocialMate Trigger** or your own receiver, never over MCP:

| Event | Fires when |
|---|---|
| `message.delivered` | Your message reached the recipient's phone (two grey ticks) |
| `message.read` | They opened it (two blue ticks) |

Both carry `messageId`, `status` and `fromMe: true` — correlate on the `messageId` your send returned
and the notification loop closes. They fire **only for messages the operator sent**: an inbound
message the operator reads on their own phone never emits one, so `message.read` always means *they
read yours*, never *you read theirs*.

## Scope & tiers

Tools honor the API key's **scope** and your **license tier**, exactly like the REST API:

| | Free | Pro |
|---|:---:|:---:|
| List chats (with a last-message preview), contacts, groups, media | ✅ | ✅ |
| Send **text**; reactions, read receipts, typing | ✅ | ✅ |
| Anti-ban status, capabilities, sync status, queue & batch status | ✅ | ✅ |
| Send **media**, polls, locations, contact cards; create/manage groups | — | ✅ |
| Read messages (history, search, new-message poll), **Get AI Context**, poll results, start a history sync | — | ✅ |
| Smart queue (schedule / batch / cancel / retry / pause) | — | ✅ |
| Supervise SocialMate's Claude Agent (`whatsapp_agent_*`) | — | ✅ |

A gated tool returns a clear *"requires Pro"* error rather than failing silently, so the agent can
adapt (e.g. fall back to a plain text send).

## Develop / explore

Browse and call every tool interactively with the MCP Inspector:

```bash
printf 'SocialMate API key: '; read -rs SOCIALMATE_API_KEY; echo
npx @modelcontextprotocol/inspector -e SOCIALMATE_API_KEY="$SOCIALMATE_API_KEY" npx -y socialmate-mcp
```

The first line asks for your key (from **API & Integrations → MCP**) without echoing it or saving it
in your shell history. Add `-e SOCIALMATE_BASE_URL=…` only if the app is not at
`http://127.0.0.1:3456`. (You can also set both in the Inspector's **Environment Variables** panel.)

Run the test suite (spawns the server against a mock REST API and drives it over MCP):

```bash
npm install
npm test
```

## Prefer n8n?

Building visual, triggered workflows instead of a desktop assistant? SocialMate also ships a native
**[n8n node](https://www.npmjs.com/package/n8n-nodes-socialmate)** whose every operation is usable as
an AI-Agent tool. Same WhatsApp, different client — see the
[AI agents guide](https://socialmate.app/docs/n8n-ai-agents).

## License

[MIT](LICENSE) © SocialMate Ltd.
