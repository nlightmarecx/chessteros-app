// Checks the picture server's rules with a stand-in for Cloudflare's models. Run: npm run check:pictures
import assert from 'node:assert/strict';
import worker from '../picture-server/worker.js';

const APP = 'https://nlightmarecx.github.io';
const seen = [];
const env = (text, picture = async () => ({ image: '/9j/abc' }), success = true) => ({
  LIMIT: { limit: async () => ({ success }) },
  AI: {
    run: async (model, input) => {
      if (model.includes('gemma')) return { choices: [{ message: { content: text } }] };
      const form = await new Response(input.multipart.body, { headers: { 'content-type': input.multipart.contentType } }).formData();
      seen.push(form);
      return picture(seen.length);
    },
  },
});
const call = async (e, body = { words: 'ეტლი სვანური კოშკით' }, origin = APP) => {
  seen.length = 0;
  const r = await worker.fetch(new Request('https://x.dev/', { method: 'POST', headers: { origin }, body: typeof body === 'string' ? body : JSON.stringify(body) }), e);
  return { status: r.status, body: await r.json().catch(() => null), cors: r.headers.get('access-control-allow-origin') };
};
const GOOD = '```json\n{"ok":true,"piece":"A rook shaped like a stone tower."}\n```';

let r = await call(env(GOOD));
assert.equal(r.status, 200);
assert.equal(r.cors, APP);
assert.equal(r.body.pictures.length, 4);
assert.match(r.body.pictures[0], /^data:image\/jpeg;base64,/);
assert.match(seen[0].get('prompt'), /stone tower.*hand-painted miniature/);
assert.ok(!seen[0].get('prompt').includes('სვანური'), 'the player’s own words must not reach the picture model');
assert.equal(new Set(seen.map((f) => f.get('seed'))).size, 4);

r = await call(env('{"ok":false}'));
assert.deepEqual([r.status, r.body.error, seen.length], [422, 'unfit', 0]);
r = await call(env('I would rather chat'));
assert.deepEqual([r.status, seen.length], [502, 0]);
r = await call(env(GOOD), 'not json');
assert.equal(r.status, 400);
r = await call(env(GOOD), { words: 'a'.repeat(201) });
assert.equal(r.status, 400);
r = await call(env(GOOD), undefined, 'https://elsewhere.example');
assert.equal(r.status, 403);
r = await call(env(GOOD, undefined, false));
assert.deepEqual([r.status, r.body.error], [429, 'slow']);
r = await call(env(GOOD, async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); }));
assert.deepEqual([r.status, r.body.error], [429, 'usedup']);
r = await call(env(GOOD, async (n) => { if (n === 2) throw new Error('busy'); return { image: 'iVBORabc' }; }));
assert.equal(r.body.pictures.length, 3);
console.log('Picture server: all checks passed');
