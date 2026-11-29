// How the Worker signs in to GitHub. With a GitHub App configured (GH_APP_ID and the GH_APP_PRIVATE_KEY secret) it asks for a
// short-lived installation token that can only write issues in the one target repository. Without a private key it falls back to
// the GH_TOKEN secret. A configured but broken App is an error: it never silently falls back to the token.

const API = 'https://api.github.com';

export const githubHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'straatwijsheid-form-worker',
});

const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8 = (s) => new TextEncoder().encode(s);

/** One DER element: tag, length, contents. */
function der(tag, body) {
  const length = [];
  if (body.length < 128) length.push(body.length);
  else {
    for (let n = body.length; n > 0; n >>= 8) length.unshift(n & 0xff);
    length.unshift(0x80 | length.length);
  }
  return Uint8Array.from([tag, ...length, ...body]);
}

/**
 * GitHub hands out PKCS#1 keys ("BEGIN RSA PRIVATE KEY"); Web Crypto only imports PKCS#8. Both are accepted: a PKCS#1 key is
 * wrapped as PKCS#8, i.e. SEQUENCE { INTEGER 0, SEQUENCE { OID rsaEncryption, NULL }, OCTET STRING key }.
 */
export function pkcs8FromPem(pem) {
  const m = /-----BEGIN (RSA )?PRIVATE KEY-----([A-Za-z0-9+/=\s]+)-----END (?:RSA )?PRIVATE KEY-----/.exec(String(pem));
  if (!m) throw new Error('GH_APP_PRIVATE_KEY is not a PEM private key');
  const bytes = Uint8Array.from(atob(m[2].replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  if (!m[1]) return bytes;
  const rsaEncryption = [0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
  return der(0x30, [...der(0x02, [0]), ...der(0x30, rsaEncryption), ...der(0x04, bytes)]);
}

/** The App's own short-lived JSON Web Token (GitHub allows at most 10 minutes). */
export async function appJwt(appId, pem, now = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey('pkcs8', pkcs8FromPem(pem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const part = (o) => base64url(utf8(JSON.stringify(o)));
  const unsigned = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iat: now - 60, exp: now + 540, iss: String(appId) })}`;
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(unsigned));
  return `${unsigned}.${base64url(new Uint8Array(signature))}`;
}

/** The token to create the issue with. Errors name the step and GitHub's status only, never a key or token. */
export async function issueToken(env) {
  if (!env.GH_APP_PRIVATE_KEY) {
    if (!env.GH_TOKEN) throw new Error('no GitHub App key and no GH_TOKEN configured');
    return env.GH_TOKEN;
  }
  if (!env.GH_APP_ID) throw new Error('GH_APP_ID is not set');
  const headers = githubHeaders(await appJwt(env.GH_APP_ID, env.GH_APP_PRIVATE_KEY));

  const found = await fetch(`${API}/repos/${env.ISSUE_REPO}/installation`, { headers });
  if (!found.ok) throw new Error(`finding the App installation: GitHub answered ${found.status}`);
  const { id } = await found.json();

  // Ask for less than the App could give: this one repository, issues only.
  const minted = await fetch(`${API}/app/installations/${id}/access_tokens`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ repositories: [env.ISSUE_REPO.split('/')[1]], permissions: { issues: 'write' } }),
  });
  if (!minted.ok) throw new Error(`getting an installation token: GitHub answered ${minted.status}`);
  return (await minted.json()).token;
}
