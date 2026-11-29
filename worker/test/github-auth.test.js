import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import worker from '../src/index.js';
import { appJwt, issueToken, pkcs8FromPem } from '../src/github-auth.js';

// Throwaway keys made for each run; no real key is ever in the repository.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pkcs1 = privateKey.export({ type: 'pkcs1', format: 'pem' });      // the format GitHub downloads
const pkcs8 = privateKey.export({ type: 'pkcs8', format: 'pem' });

const decode = (s) => JSON.parse(Buffer.from(s, 'base64url').toString());
const app = { ISSUE_REPO: 'straatwijsheid/knowledge', GH_APP_ID: '123', GH_APP_PRIVATE_KEY: pkcs1, GH_TOKEN: 'personal-token' };

function stubGitHub({ lookup = 200, mint = 201 } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    calls.push({ url: u, init });
    if (u.hostname === 'challenges.cloudflare.com') return new Response(JSON.stringify({ success: true }));
    if (u.pathname.endsWith('/installation')) return new Response(JSON.stringify({ id: 777 }), { status: lookup });
    if (u.pathname.endsWith('/access_tokens')) return new Response(JSON.stringify({ token: 'installation-token' }), { status: mint });
    return new Response(JSON.stringify({ number: 1, html_url: 'https://github.com/x/y/issues/1' }), { status: 201 });
  };
  return calls;
}

test('the converted PKCS#1 key is byte for byte the PKCS#8 form', () => {
  assert.deepEqual(Buffer.from(pkcs8FromPem(pkcs1)), privateKey.export({ type: 'pkcs8', format: 'der' }));
  assert.deepEqual(Buffer.from(pkcs8FromPem(pkcs8)), privateKey.export({ type: 'pkcs8', format: 'der' }));
});

test('the App JWT is validly signed, names the App and lasts at most 10 minutes', async () => {
  for (const pem of [pkcs1, pkcs8]) {
    const [h, p, sig] = (await appJwt('123', pem, 1_000_000)).split('.');
    assert.ok(verify('RSA-SHA256', Buffer.from(`${h}.${p}`), publicKey, Buffer.from(sig, 'base64url')));
    assert.deepEqual(decode(h), { alg: 'RS256', typ: 'JWT' });
    assert.deepEqual(decode(p), { iat: 999_940, exp: 1_000_540, iss: '123' });
  }
});

test('the installation token is limited to the one repository and to issues', async () => {
  const calls = stubGitHub();
  assert.equal(await issueToken(app), 'installation-token');
  assert.equal(calls[0].url.href, 'https://api.github.com/repos/straatwijsheid/knowledge/installation');
  assert.equal(calls[1].url.href, 'https://api.github.com/app/installations/777/access_tokens');
  assert.deepEqual(JSON.parse(calls[1].init.body), { repositories: ['knowledge'], permissions: { issues: 'write' } });
});

test('a submission is created with the installation token, not the personal one', async () => {
  const calls = stubGitHub();
  const request = new Request('https://w.example/submit', { method: 'POST', headers: { Origin: 'https://straatwijsheid.nl' },
    body: JSON.stringify({ street: 'a', gemeente: 'b', answer: 'c', consent: true, 'cf-turnstile-response': 't' }) });
  const r = await worker.fetch(request, { ...app, ALLOWED_ORIGIN: 'https://straatwijsheid.nl', TURNSTILE_SECRET: 's' });
  assert.equal(r.status, 200);
  const created = calls.find((c) => c.url.pathname === '/repos/straatwijsheid/knowledge/issues');
  assert.equal(created.init.headers.Authorization, 'Bearer installation-token');
  assert.ok(!calls.some((c) => String(c.init.headers?.Authorization).includes('personal-token')));
});

test('without a private key the token is used and GitHub is not asked for anything', async () => {
  const calls = stubGitHub();
  assert.equal(await issueToken({ ...app, GH_APP_PRIVATE_KEY: undefined }), 'personal-token');
  assert.equal(calls.length, 0);
});

test('a broken App fails without falling back, and errors carry no secrets', async () => {
  for (const [stub, env, message] of [
    [{ lookup: 404 }, app, /installation: GitHub answered 404/],
    [{ mint: 422 }, app, /installation token: GitHub answered 422/],
    [{}, { ...app, GH_APP_PRIVATE_KEY: 'not a key' }, /not a PEM private key/],
    [{}, { ...app, GH_APP_ID: '' }, /GH_APP_ID/],
    [{}, { ISSUE_REPO: app.ISSUE_REPO }, /no GitHub App key and no GH_TOKEN/],
  ]) {
    stubGitHub(stub);
    await assert.rejects(issueToken(env), (e) => message.test(e.message) && !e.message.includes('personal-token') && !e.message.includes('PRIVATE KEY-----'));
  }
});
