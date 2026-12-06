import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/index.js';

const env = {
  ASSETS: {
    fetch(request) {
      return new Response(new URL(request.url).pathname, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      });
    },
  },
};

test('Earth View root serves the isolated landing page with security headers', async () => {
  const response = await worker.fetch(new Request('https://earthview.brentstees.com/'), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(response.headers.get('content-security-policy'), /img-src 'self'/);
  assert.equal(response.headers.get('permissions-policy'), 'camera=(), geolocation=(), microphone=()');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await response.text(), '/_earthview/index-page.data');
});

test('Earth View serves privacy, support, and approved assets but isolates private and portfolio routes', async () => {
  const policy = await worker.fetch(
    new Request('https://earthview.brentstees.com/privacy.html'),
    env,
  );
  assert.equal(policy.status, 200);
  assert.equal(policy.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(policy.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(policy.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(policy.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await policy.text(), '/_earthview/privacy-policy.data');

  const support = await worker.fetch(
    new Request('https://earthview.brentstees.com/support.html'),
    env,
  );
  assert.equal(support.status, 200);
  assert.equal(support.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(support.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(support.headers.get('permissions-policy'), 'camera=(), geolocation=(), microphone=()');
  assert.equal(support.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(support.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await support.text(), '/_earthview/support-page.data');

  const screenshot = await worker.fetch(
    new Request('https://earthview.brentstees.com/assets/shared-area.jpg'),
    env,
  );
  assert.equal(screenshot.status, 200);
  assert.equal(screenshot.headers.get('content-type'), 'image/jpeg');
  assert.equal(screenshot.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.equal(screenshot.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(await screenshot.text(), '/_earthview/assets/shared-area.jpg');

  for (const path of [
    '/_earthview/index-page.data',
    '/_earthview/privacy-policy.data',
    '/_earthview/support-page.data',
    '/_earthview/assets/shared-area.jpg',
  ]) {
    const privateAsset = await worker.fetch(
      new Request(`https://earthview.brentstees.com${path}`),
      env,
    );
    assert.equal(privateAsset.status, 404);
  }

  const unrelated = await worker.fetch(
    new Request('https://earthview.brentstees.com/digest/'),
    env,
  );
  assert.equal(unrelated.status, 404);
  assert.equal(unrelated.headers.get('x-content-type-options'), 'nosniff');
});

test('existing apex and www behavior remains unchanged', async () => {
  const www = await worker.fetch(new Request('https://www.brentstees.com/digest/'), env);
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://brentstees.com/digest/');

  const apex = await worker.fetch(new Request('https://brentstees.com/digest/'), env);
  assert.equal(apex.status, 200);
  assert.equal(await apex.text(), '/digest/');
});

test('Earth View backing assets are not public on the portfolio host', async () => {
  const response = await worker.fetch(
    new Request('https://brentstees.com/_earthview/privacy-policy.data'), env,
  );
  assert.equal(response.status, 404);
});
