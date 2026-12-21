// `npm version` runs this (the "version" lifecycle script) after bumping package.json and
// before the release commit, so the MCP Registry manifest always names the version npm
// publishes. The registry refuses a server.json whose package version is not on npm.
import { readFileSync, writeFileSync } from 'node:fs';

const pkgUrl = new URL('../package.json', import.meta.url);
const serverUrl = new URL('../server.json', import.meta.url);

const { version } = JSON.parse(readFileSync(pkgUrl, 'utf8'));
const server = JSON.parse(readFileSync(serverUrl, 'utf8'));

server.version = version;
for (const p of server.packages) p.version = version;

writeFileSync(serverUrl, `${JSON.stringify(server, null, 2)}\n`);
