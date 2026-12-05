import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../middleware.js',import.meta.url),'utf8');

test('REBORN 2 page and module are public without HUB credentials', async () => {
  assert.match(source,/url\.pathname === '\/reborn2\.html'/);
  assert.match(source,/url\.pathname === '\/reborn2-view\.mjs'/);
});

test('REBORN 2 read API permits GET but not POST', async () => {
  assert.match(source,/request\.method === 'GET' && url\.pathname === '\/api\/reborn2-public'/);
  assert.doesNotMatch(source,/request\.method === 'POST' && url\.pathname === '\/api\/reborn2-public'/);
});

test('legacy HUB route remains protected when credentials are absent', async () => {
  assert.doesNotMatch(source,/url\.pathname === '\/today\.html'/);
  assert.match(source,/LAB HUB is temporarily unavailable/);
});
