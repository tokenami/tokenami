import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const stateRef = 'refs/heads/discord-release-state';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function loadState() {
  // Only a missing branch means first run. Never post on a failed lookup.
  if (!git('ls-remote', 'origin', stateRef)) return { messages: {} };
  git('fetch', '--depth=1', 'origin', stateRef);
  return {
    parent: git('rev-parse', 'FETCH_HEAD'),
    messages: JSON.parse(git('show', 'FETCH_HEAD:messages.json')),
  };
}

function saveState(messages, parent) {
  // Keep the state branch independent of the release tag and the checked-out code.
  const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], {
    input: JSON.stringify(messages, null, 2) + '\n',
    encoding: 'utf8',
  }).trim();
  const tree = execFileSync('git', ['mktree'], {
    input: `100644 blob ${blob}\tmessages.json\n`,
    encoding: 'utf8',
  }).trim();
  const parents = parent ? ['-p', parent] : [];
  const commit = git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit-tree',
    tree,
    ...parents,
    '-m',
    'Link Discord release announcement'
  );
  git('push', 'origin', `${commit}:${stateRef}`);
}

function getRelease() {
  const { GITHUB_REPOSITORY, RELEASE_ID, RELEASE_TAG } = process.env;
  const tag = RELEASE_TAG?.trim();
  // A queued edit may have been superseded. Always fetch the current notes.
  const target = RELEASE_ID || (tag ? 'tags/' + encodeURIComponent(tag) : 'latest');
  return JSON.parse(execFileSync('gh', ['api', `repos/${GITHUB_REPOSITORY}/releases/${target}`]));
}

function embed(release) {
  const url = release.html_url;
  const header = `**[${release.name || release.tag_name}](${url})**\n\n`;
  const footer = `\n\n**[View release note on GitHub](${url})**`;
  const moreFooter = `\n\n**There's more in this release. [Read the full notes on GitHub](${url})**`;
  let notes = (release.body || '')
    .replace(/\r\n?/g, '\n')
    // Migration prompts stay on GitHub. They use up most of Discord's character limit.
    .replace(/^\*\*AI migration prompt\*\*\n+(`{3,}).*\n[\s\S]*?\n\1\n*/gm, '')
    .replace(/^### (.+)$/gm, '__**$1**__')
    .replace(/^#### (.+)$/gm, '**$1**');
  const limit = 4096 - header.length;
  if (notes.length + footer.length > limit) {
    notes = truncate(notes, limit - moreFooter.length) + moreFooter;
  } else {
    notes += footer;
  }
  return {
    title: '🚀 New Release Published!',
    description: header + notes,
    color: 16760358,
  };
}

function truncate(notes, limit) {
  // End on a whole line, outside any code block, so links and formatting stay intact.
  const cut = notes.slice(0, limit - 2);
  let end = cut.lastIndexOf('\n');
  const fences = [...cut.slice(0, Math.max(end, 0)).matchAll(/^```/gm)];
  if (fences.length % 2) end = fences.at(-1).index;
  return end > 0 ? cut.slice(0, end).trimEnd() + '\n…' : cut + '…';
}

export async function sync(release, messages, { action, messageId, webhook }, request = fetch) {
  if (release.draft) throw new Error('Cannot announce a draft release');
  if (!webhook) throw new Error('Missing Discord webhook');
  const saved = messages[release.id];
  const id = messageId?.trim() || saved;
  if (!id && action === 'edited') {
    console.warn('::warning::No announcement linked. Run manually with the tag and message ID.');
    return;
  }
  if (id && !/^\d{17,20}$/.test(id)) throw new Error('Invalid Discord message ID');
  const url = new URL(webhook);
  if (id) url.pathname = url.pathname.replace(/\/$/, '') + '/messages/' + id;
  else url.searchParams.set('wait', 'true');

  async function discord(method, payload) {
    const response = await request(url, {
      method,
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Discord ${method} failed (HTTP ${response.status})`);
    return response.json();
  }

  if (id && id !== saved) {
    const original = await discord('GET');
    if (!original.embeds?.[0]?.description?.includes(`](${release.html_url})`)) {
      throw new Error('The message does not link to this release');
    }
  }
  const payload = { embeds: [embed(release)], allowed_mentions: { parse: [] } };
  if (!id) {
    payload.username = 'tokenami';
    payload.avatar_url = 'https://avatars.githubusercontent.com/u/140247736?s=400&v=4';
  }
  const result = await discord(id ? 'PATCH' : 'POST', payload);
  if (!result.id || (id && result.id !== id)) throw new Error('Unexpected Discord message ID');
  console.log(`Discord message ${result.id} for release ${release.id}`);
  if (result.id !== saved) return { ...messages, [release.id]: result.id };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const release = getRelease();
  const state = loadState();
  const messages = await sync(release, state.messages, {
    action: process.env.RELEASE_ACTION,
    messageId: process.env.MESSAGE_ID,
    webhook: process.env.WEBHOOK_URL,
  });
  if (messages) saveState(messages, state.parent);
}
