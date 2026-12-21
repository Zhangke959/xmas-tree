// Uploads ./dist to the Aliyun OSS bucket that backs surprisetree.xyz and then
// asks the CDN to drop its cached entry for the shell.
//
// Usage: ALIYUN_AK_ID=... ALIYUN_AK_SECRET=... node scripts/deploy.mjs [dir]
//
// Everything below uses plain fetch + node:crypto so the workflow needs no
// extra CLI tooling on the runner.

import { createHash, createHmac, randomUUID } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ak = process.env.ALIYUN_AK_ID;
const sk = process.env.ALIYUN_AK_SECRET;
if (!ak || !sk) {
  console.error('ALIYUN_AK_ID / ALIYUN_AK_SECRET are required');
  process.exit(1);
}

const bucket = process.env.OSS_BUCKET ?? 'surprisetree-site';
const endpoint = process.env.OSS_ENDPOINT ?? 'oss-cn-hangzhou.aliyuncs.com';
const site = process.env.SITE_DOMAIN ?? 'surprisetree.xyz';
const base = `https://${bucket}.${endpoint}`;
const dist = process.argv[2] ?? 'dist';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

const cacheFor = (key) =>
  key.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable';

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
};
walk(dist);

const sign = (method, key, headers) => {
  const canonicalHeaders = `${headers['x-oss-'] ?? ''}`;
  const stringToSign = `${method}\n${headers.md5 ?? ''}\n${headers.type}\n${headers.date}\n${canonicalHeaders}/${bucket}/${key}`;
  return createHmac('sha1', sk).update(stringToSign).digest('base64');
};

const put = async (path) => {
  const key = relative(dist, path).split('\\').join('/');
  const body = readFileSync(path);
  const md5 = createHash('md5').update(body).digest();
  const headers = {
    date: new Date().toUTCString(),
    type: mime[extname(key)] ?? 'application/octet-stream',
    md5: md5.toString('base64'),
    cache: cacheFor(key),
  };
  const auth = `OSS ${ak}:${sign('PUT', key, headers)}`;
  const response = await fetch(`${base}/${key}`, {
    method: 'PUT',
    headers: {
      Date: headers.date,
      'Content-Type': headers.type,
      'Content-MD5': headers.md5,
      'Cache-Control': headers.cache,
      Authorization: auth,
    },
    body,
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`${key}: ${response.status} ${text.slice(0, 200)}`);
  }
  console.log(`uploaded ${key} (${body.length} bytes)`);
};

// RefreshObjectCaches is an RPC-style OpenAPI call: sort + percent-encode the
// parameters, sign with HMAC-SHA1 over "GET&%2F&encoded-query".
const refresh = async (objectPath) => {
  const params = {
    AccessKeyId: ak,
    Action: 'RefreshObjectCaches',
    Format: 'JSON',
    ObjectPath: objectPath,
    ObjectType: 'File',
    SignatureMethod: 'HMAC-SHA1',
    SignatureNonce: randomUUID(),
    SignatureVersion: '1.0',
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Version: '2018-05-10',
  };
  const encode = (value) =>
    encodeURIComponent(value).replace(/\+/g, '%20').replace(/\*/g, '%2A').replace(/%7E/g, '~');
  const query = Object.keys(params)
    .sort()
    .map((key) => `${encode(key)}=${encode(params[key])}`)
    .join('&');
  const signature = createHmac('sha1', `${sk}&`)
    .update(`GET&${encode('/')}&${encode(query)}`)
    .digest('base64');
  const response = await fetch(`https://cdn.aliyuncs.com/?${query}&Signature=${encode(signature)}`);
  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.Code) {
    console.warn(`cdn refresh ${objectPath}: ${json.Message ?? response.status}`);
  } else {
    console.log(`cdn refreshed ${objectPath}`);
  }
};

await Promise.all(files.map(put));
await refresh(`https://${site}/`);
await refresh(`https://${site}/index.html`);
console.log('done');
