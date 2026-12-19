import assert from 'node:assert/strict';
import test from 'node:test';
import { sync } from './release-discord.mjs';

const release = {
  id: 42,
  tag_name: 'v1',
  html_url: 'https://github.com/tokenami/tokenami/releases/tag/v1',
  body: '### Release Notes\r\n#### Fix\n`css()`',
};
const id = '1234567890123456789';
const webhook = 'https://discord.invalid/api/webhooks/123/test';
const options = { webhook, action: 'published' };

test('publish saves the ID and edits and retries update the same announcement', async () => {
  const state = await sync(release, {}, options, async (url, { method, body }) => {
    assert.equal(method, 'POST');
    assert.equal(url.searchParams.get('wait'), 'true');
    assert.ok(JSON.parse(body).embeds[0].description.includes('__**Release Notes**__\n**Fix**'));
    return Response.json({ id });
  });
  assert.deepEqual(state, { 42: id });
  for (const action of ['edited', 'published']) {
    const updated = { ...release, body: 'updated' };
    const result = await sync(
      updated,
      state,
      { webhook, action },
      async (url, { method, body }) => {
        assert.equal(method, 'PATCH');
        assert.equal(url.href, webhook + '/messages/' + id);
        assert.ok(JSON.parse(body).embeds[0].description.includes('updated'));
        return Response.json({ id });
      }
    );
    assert.equal(result, undefined);
  }
});

test('manual linking verifies the old message before saving the mapping', async () => {
  const calls = [];
  const state = await sync(release, {}, { webhook, messageId: id }, async (_, { method }) => {
    calls.push(method);
    return Response.json({ id, embeds: [{ description: `**[v1](${release.html_url})**` }] });
  });
  assert.deepEqual(calls, ['GET', 'PATCH']);
  assert.deepEqual(state, { 42: id });
});

test('unlinked edits, invalid IDs and mismatched releases never post', async () => {
  const unexpected = () => assert.fail('unexpected request');
  await sync(release, {}, { webhook, action: 'edited' }, unexpected);
  await assert.rejects(sync(release, {}, { webhook, messageId: 'bad' }, unexpected), /Invalid/);
  await assert.rejects(
    sync(release, {}, { webhook, messageId: id }, async (_, { method }) => {
      assert.equal(method, 'GET');
      return Response.json({ embeds: [] });
    }),
    /does not link/
  );
});

test('a failed edit surfaces the Discord error without creating a replacement', async () => {
  await assert.rejects(
    sync(release, { 42: id }, options, async (_, { method }) => {
      assert.equal(method, 'PATCH');
      return new Response(null, { status: 404 });
    }),
    /HTTP 404/
  );
});

test('long notes retain the release link within the embed limit', async () => {
  await sync({ ...release, body: 'x'.repeat(5000) }, {}, options, async (_, { body }) => {
    const description = JSON.parse(body).embeds[0].description;
    assert.equal(description.length, 4096);
    assert.ok(description.endsWith(`[View release note on GitHub](${release.html_url})**`));
    return Response.json({ id });
  });
});
