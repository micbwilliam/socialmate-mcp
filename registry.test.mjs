// The MCP Registry verifies ownership by reading `mcpName` from the PUBLISHED npm package
// and refuses a server.json that disagrees with it, so these must never drift.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');
const server = require('./server.json');

test('server.json name matches package.json mcpName', () => {
	assert.equal(server.name, pkg.mcpName);
	assert.match(pkg.mcpName, /^io\.github\.micbwilliam\//);
});

test('server.json versions match package.json version', () => {
	assert.equal(server.version, pkg.version);
	for (const p of server.packages) {
		assert.equal(p.identifier, pkg.name);
		assert.equal(p.version, pkg.version);
	}
});

test('registry description fits the 100-character limit', () => {
	assert.ok(server.description.length <= 100, `${server.description.length} chars`);
});

test('every env var the server reads is declared in server.json', () => {
	const declared = new Set(server.packages[0].environmentVariables.map((v) => v.name));
	for (const name of ['SOCIALMATE_API_KEY', 'SOCIALMATE_BASE_URL']) assert.ok(declared.has(name), name);
});
