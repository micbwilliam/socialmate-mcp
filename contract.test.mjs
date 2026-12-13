import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS } from './tools.mjs';

/**
 * Contract-drift guard, mirroring the n8n node's `test/contract/drift.test.ts`.
 *
 * This package lives in its own public repo, so it reads a vendored snapshot of
 * the app's canonical `docs/product-facts.json` — refresh it from an SM4
 * checkout with `npm run sync:contract` (same pattern as the n8n node). If the
 * app adds, moves or deprecates a REST endpoint, these assertions fail until
 * the MCP catalog is brought back into lockstep, or the endpoint is explicitly
 * declared unexposed below with a reason.
 *
 * That last part is the point: MCP shipped for months with no media-read tools
 * and no bulk-send tool, and nothing noticed, because "not exposed" was a
 * silence rather than a decision.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const facts = JSON.parse(readFileSync(join(HERE, 'test', 'fixtures', 'product-facts.json'), 'utf8'));

/**
 * Endpoints the MCP server deliberately does NOT expose, each with the reason.
 * A NEW endpoint in the app fails this test until it is either given a tool or
 * added here on purpose — silence is not a decision.
 */
const NOT_EXPOSED = {
	// Key & delivery plumbing: an agent minting credentials or rewiring where
	// events land is a footgun, and it can't verify the consequences. App only.
	'GET /v1/api-keys': 'API-key management belongs in the app, not in the agent that uses the key.',
	'POST /v1/api-keys': 'An agent must not mint credentials for itself.',
	'DELETE /v1/api-keys/:param': 'An agent must not revoke the key it (or another integration) is using.',
	'POST /v1/api-keys/:param/rotate': 'Rotating a key mid-session breaks live integrations; a human does this.',
	'GET /v1/webhooks': 'Webhook wiring is delivery infrastructure the user owns; MCP has no inbound push to wire anyway.',
	'POST /v1/webhooks': 'An agent must not point event delivery somewhere new.',
	'PATCH /v1/webhooks/:param': 'Same — rewiring delivery is a human decision.',
	'DELETE /v1/webhooks/:param': 'Deleting an endpoint silently breaks someone else\'s automation.',
	'GET /v1/webhooks/:param': 'No agent use without the management verbs above.',
	'GET /v1/webhooks/:param/deliveries': 'Delivery debugging is an app/ops surface.',
	'POST /v1/webhooks/:param/test': 'Ops surface; firing test events at a live endpoint is not agent business.',

	// Raw media bytes: an unbounded binary blob dumped into the model context.
	// whatsapp_get_media serves the thumbnail instead — enough to SEE the media,
	// bounded in size. Full-resolution reads stay on the HTTP API.
	'GET /v1/accounts/:param/media/:param/file': 'Raw bytes (up to ~15 MB) would blow the context window; whatsapp_get_media returns the bounded thumbnail instead.',
	'POST /v1/accounts/:param/media/:param/download': 'Spends disk/network on the user\'s machine; the downloader already runs on its own policy.',
	'DELETE /v1/accounts/:param/media/:param': 'Destructive and irreversible — an agent must not delete the user\'s media.',
	'POST /v1/media/cleanup': 'Destructive retention sweep; belongs to the app\'s media policy, not an agent.',
	'GET /v1/media/queue': 'Downloader-internals telemetry; nothing an agent can act on.',
	'GET /v1/accounts/:param/media/stats': 'Storage accounting for the app\'s Media page, not a conversational need.',
	'GET /v1/accounts/:param/media/:param': 'Redundant — whatsapp_list_media already returns every field of an item.',

	// Per-account outbound proxy: network infrastructure, set once by the user.
	'GET /v1/accounts/:param/proxy': 'Network infrastructure; the user configures a proxy in the app.',
	'PUT /v1/accounts/:param/proxy': 'An agent must not re-route a live account\'s traffic.',
	'DELETE /v1/accounts/:param/proxy': 'Same — dropping the proxy would silently expose the server\'s real IP.',

	// Server-health / metadata routes with no conversational use. What an agent
	// actually needs to know about itself is in whatsapp_get_capabilities.
	'GET /v1/status': 'Server health; whatsapp_get_capabilities tells the agent what it needs about itself.',
	'GET /v1/version': 'Build metadata; no agent decision depends on it.',
	'GET /v1/network/status': 'Tunnel/API server state — an ops surface.',
	'GET /v1/accounts/:param': 'Redundant — whatsapp_list_accounts returns each account with its live state.',

	// SocialMate's own WhatsApp agent (Pro, aiEnabled). MCP supervises it — list,
	// pause/resume, approvals, hand-offs, a human reply, event jobs, usage,
	// knowledge — but building and configuring an agent stays in the app, where
	// the user sees the provider test, the persona and the consequences.
	'POST /v1/accounts/:param/agent': 'Creating an agent is a setup decision (provider, keys, autonomy) that belongs in the app, not in an agent the user is chatting with.',
	'PATCH /v1/agents/:param': 'Agent configuration (persona, autonomy, jobs, tool policies, budget, owner numbers) belongs in the app; an outside model rewriting another agent\'s instructions is a footgun.',
	'DELETE /v1/agents/:param': 'Destructive and irreversible — deleting an agent drops its setup and history; a human does this in the app.',
	'GET /v1/agents/:param/runs': 'Per-turn debugging trace for the app\'s Activity view; whatsapp_agent_usage covers what an outside agent needs.',
	'GET /v1/agents/:param/runs/:param': 'Step-level tool arguments and results of a single run — a debugging surface, unbounded in size, not a conversational need.',
	'GET /v1/agents/:param/conversations': 'Inbox listing for the app/WordPress UI; open hand-offs and approvals (the chats that need a person) are already exposed.',
	'GET /v1/agents/:param/chats/:param/messages': 'Redundant — whatsapp_get_ai_context / whatsapp_search_messages already read a chat\'s history with the proper tier gate.',
	'GET /v1/agents/:param/memory/:param': 'Per-customer memory the app\'s agent keeps for itself; reading it from outside surfaces personal data with no task attached.',
	'POST /v1/agents/:param/memory/:param': 'Writing facts into another agent\'s memory about a customer is unverifiable from here; whatsapp_update_contact covers enrichment.',
	'DELETE /v1/agents/:param/knowledge/:param': 'Destructive — removing knowledge the agent answers customers from is done in the app, where the user sees what goes.',
	'GET /v1/ai/settings': 'Global AI settings (kill switch, monthly cap) are configuration that belongs in the app; whatsapp_agent_list shows each agent\'s state.',
	'PUT /v1/ai/settings': 'Flipping the global kill switch or the spending cap for every agent is a human decision made in the app.',
	'GET /v1/ai/senses': 'Senses configuration (speech/vision providers and their keys) belongs in the app.',
	'PUT /v1/ai/senses': 'Configuration and secrets (third-party speech/vision keys) belong in the app, never in an MCP call.',
	'POST /v1/ai/senses/test': 'A provider connection test for the app\'s settings screen; it spends the user\'s provider credit for no agent task.',
	'POST /v1/connectors/wordpress': 'Pairing endpoint used by the SocialMate Agent Connect WordPress plugin; it carries signing secrets.',
	'PATCH /v1/connectors/wordpress/:param': 'Secret rotation for the WordPress plugin pairing — called by the plugin itself.',
	'DELETE /v1/connectors/wordpress/:param': 'Unpairing a website silently breaks the store\'s integration; the plugin or the app does this.',
	'POST /v1/connectors/wordpress/:param/verify': 'Pairing health check called by the WordPress plugin; nothing an outside agent acts on.',
	'POST /v1/connectors/wordpress/:param/manifest': 'Tool-list refresh pinged by the WordPress plugin when the site changes; plugin plumbing.',

	// Deprecated in the app; the unified send endpoint supersedes it.
	'POST /v1/accounts/:param/messages/media': 'Deprecated by the app — whatsapp_send_media uses the unified POST …/messages, which also auto-queues.',
};

// ── Route extraction ────────────────────────────────────────────────────────
// A tool's route is not declared, it is *derived* from the same build() the
// server calls at runtime — so a tool cannot pass this test while calling
// somewhere else. We feed build() a sample argument per input and collapse any
// segment that came from an argument back to `:param`.

const PARAM = 'smparam';

/** A structurally valid sample value for one zod schema — enough to drive build(). */
function sample(schema) {
	const def = schema?._zod?.def ?? {};
	switch (def.type) {
		case 'optional':
		case 'nullable':
		case 'default':
			return sample(def.innerType);
		case 'number':
			return 1;
		case 'boolean':
			return true;
		case 'enum':
			return Object.values(def.entries)[0];
		case 'array':
			return [sample(def.element)];
		case 'object':
			return Object.fromEntries(Object.entries(def.shape).map(([k, v]) => [k, sample(v)]));
		case 'record':
			return {};
		case 'string': {
			// A date-time field never lands in a path, and build() rejects a non-date.
			const iso = '2026-07-10T14:30:00Z';
			if (schema.safeParse(iso).success && !schema.safeParse(PARAM).success) return iso;
			return PARAM;
		}
		default:
			return PARAM; // anything else that lands in a path.
	}
}

/** `METHOD /path` for a tool, with every interpolated value normalised to :param. */
function routeOf(tool) {
	const args = Object.fromEntries(Object.entries(tool.inputSchema).map(([k, v]) => [k, sample(v)]));
	if (tool.accountScoped) args._account = PARAM;
	const { method, path } = tool.build(args);
	const normalised = path
		.split('/')
		.map((seg) => (seg === PARAM ? ':param' : seg))
		.join('/');
	return `${method.toUpperCase()} ${normalised}`;
}

/** The app writes `:id`; an OpenAPI-style mirror writes `{id}`. Both collapse to :param. */
const factRoute = (e) => `${e.method.toUpperCase()} ${e.path.replace(/\{[^}]+\}/g, ':param').replace(/:[^/]+/g, ':param')}`;

const appRoutes = new Set(facts.endpoints.map(factRoute));
const deprecatedRoutes = new Set(facts.endpoints.filter((e) => e.deprecated).map(factRoute));
const toolRoutes = new Map(TOOLS.map((t) => [t.name, routeOf(t)]));

test('normalising :param does not collapse two distinct app endpoints together', () => {
	// If it did, an MCP tool could "match" an endpoint it does not actually call.
	assert.equal(appRoutes.size, facts.endpoints.length, 'two endpoints normalise to the same route — the guard below would be blind');
});

test('every MCP tool calls an endpoint the app actually exposes', () => {
	const phantom = [...toolRoutes].filter(([, route]) => !appRoutes.has(route));
	assert.deepEqual(
		phantom.map(([name, route]) => `${name} → ${route}`),
		[],
		'these tools call routes that are not in the app’s product-facts.json',
	);
});

test('no MCP tool points at a deprecated endpoint', () => {
	const stale = [...toolRoutes].filter(([, route]) => deprecatedRoutes.has(route));
	assert.deepEqual(stale.map(([name, route]) => `${name} → ${route}`), [], 'these tools call deprecated app endpoints');
	// Sanity: the app still carries the one we know about, so this isn't vacuous.
	assert.ok(deprecatedRoutes.has('POST /v1/accounts/:param/messages/media'), 'expected the legacy media-send route to still be flagged deprecated');
});

test('every app endpoint is either an MCP tool or an explicit, reasoned omission', () => {
	const exposed = new Set(toolRoutes.values());
	const unexposed = [...appRoutes].filter((r) => !exposed.has(r)).sort();
	const allowed = Object.keys(NOT_EXPOSED).sort();

	const undeclared = unexposed.filter((r) => !NOT_EXPOSED[r]);
	assert.deepEqual(
		undeclared,
		[],
		'the app exposes these endpoints and MCP neither implements nor deliberately skips them — add a tool, or add a line to NOT_EXPOSED saying why not',
	);

	const stale = allowed.filter((r) => !unexposed.includes(r));
	assert.deepEqual(stale, [], 'NOT_EXPOSED lists routes that no longer exist (or are now exposed) — prune them');

	assert.deepEqual(unexposed, allowed);
});

test('every omission carries a reason', () => {
	for (const [route, reason] of Object.entries(NOT_EXPOSED)) {
		assert.ok(reason && reason.length > 20, `${route} needs a real reason, not "${reason}"`);
	}
});

test('the tool catalog covers the surfaces an agent needs', () => {
	const names = new Set(TOOLS.map((t) => t.name));
	// The vision loop: an agent must be able to go from "a message has media" to
	// "I have looked at it" to "I never look at it again".
	for (const n of ['whatsapp_list_media', 'whatsapp_get_media', 'whatsapp_set_media_context']) {
		assert.ok(names.has(n), `${n} is missing — the vision loop is broken without it`);
	}
	// The bulk lane: without it an agent loops send_message and gets the number banned.
	for (const n of ['whatsapp_queue_import', 'whatsapp_list_batches', 'whatsapp_cancel_batch', 'whatsapp_retry_batch']) {
		assert.ok(names.has(n), `${n} is missing — the bulk lane is incomplete without it`);
	}
	// Binary tools must declare themselves, or index.mjs will JSON-stringify bytes.
	assert.equal(TOOLS.find((t) => t.name === 'whatsapp_get_media').binary, true, 'whatsapp_get_media must be declared binary');
});

/**
 * Tier claims in tool descriptions must match the app's route gate. An LLM reads
 * "Requires SocialMate Pro" literally: on a Free licence it refuses the call or
 * tells the user to upgrade, so a Pro label on a Free route (the queue reads
 * carried one for a release) silently removes a working tool.
 *
 * The rich sends share POST /messages with free text sends; the app gates them
 * inside the handler by content kind (`apiWriteEnabled`), so the route is
 * pro:false in product-facts while the tool is genuinely Pro.
 */
const CONTENT_GATED_PRO = {
	whatsapp_send_media: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
	whatsapp_send_poll: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
	whatsapp_send_location: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
	whatsapp_send_contact: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
	whatsapp_send_event: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
	whatsapp_send_product: 'Rich content on POST /messages is gated in the handler by apiWriteEnabled.',
};
const factByRoute = new Map(facts.endpoints.map((e) => [factRoute(e), e]));

test('a tool says "Requires SocialMate Pro" exactly when the app gates its route', () => {
	const wrong = [];
	for (const tool of TOOLS) {
		const fact = factByRoute.get(toolRoutes.get(tool.name));
		const claimsPro = /Requires SocialMate Pro\b/.test(tool.description);
		const proRoute = Boolean(fact?.pro) || Boolean(CONTENT_GATED_PRO[tool.name]);
		if (claimsPro !== proRoute) wrong.push(`${tool.name} (${toolRoutes.get(tool.name)}): description ${claimsPro ? 'claims' : 'omits'} Pro, app route is ${fact?.pro ? 'Pro' : 'Free'}`);
		if (/Available on every tier/.test(tool.description) && proRoute) wrong.push(`${tool.name}: says "every tier" but the route is Pro`);
	}
	assert.deepEqual(wrong, []);
});

test('content-gated Pro exceptions still point at the shared free send route', () => {
	for (const name of Object.keys(CONTENT_GATED_PRO)) {
		assert.equal(toolRoutes.get(name), 'POST /v1/accounts/:param/messages', `${name} no longer uses the shared send route — drop it from CONTENT_GATED_PRO`);
	}
});
