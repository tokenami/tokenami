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
    assert.ok(description.length <= 4096);
    assert.ok(
      description.endsWith(
        `**There's more in this release. [Read the full notes on GitHub](${release.html_url})**`
      )
    );
    return Response.json({ id });
  });
});

test('migration prompts are left out while other code blocks remain', async () => {
  const prompt = '**AI migration prompt**\r\n\r\n```text\r\nMigrate this.\r\n\r\n1. Step\r\n```';
  const code = '```ts\r\ncreateConfig({});\r\n```';
  const body = `#### One\r\n\r\n${code}\r\n\r\n${prompt}\r\n\r\n#### Two\r\n\r\n${prompt}\r\n\r\nEnd`;
  await sync({ ...release, body }, {}, options, async (_, { body }) => {
    const description = JSON.parse(body).embeds[0].description;
    assert.ok(
      description.includes(
        '**One**\n\n```ts\ncreateConfig({});\n```\n\n**Two**\n\nEnd\n\n**[View release note'
      )
    );
    return Response.json({ id });
  });
});

test('long notes never end inside a link or code block', async () => {
  const link = '- Fix [#1](https://github.com/tokenami/tokenami/pull/1)';
  const cases = [`${link}\n`.repeat(200), `${link}\n\n\`\`\`ts\n${'code();\n'.repeat(1000)}\`\`\``];
  for (const body of cases) {
    await sync({ ...release, body }, {}, options, async (_, { body }) => {
      const description = JSON.parse(body).embeds[0].description;
      assert.ok(description.length <= 4096);
      assert.ok(description.includes(`${link}\n…\n\n**There's more in this release.`));
      return Response.json({ id });
    });
  }
});
