import type { Config } from '@tokenami/config';

// Only a single marker compound related directly to the styled element.
// Keep predicates literal so attribute values and pseudo-classes stay distinct.
const predicate = /(?::[a-zA-Z][\w-]*|\[[\w-]+(?:=(?:"[\w-]+"|'[\w-]+'|[\w-]+))?\])/;
const marker = new RegExp(`^\\.([a-zA-Z_][\\w-]*)(?:${predicate.source})*$`);
const wrapped = new RegExp(`^:(?:where|is)\\(([^()]+)\\)(?:${predicate.source})*$`);

function relationship(value: string) {
  const match = /^(.+?)(?:\s+|\s*[>+~]\s*)&$/.exec(value.trim());
  if (!match?.[1]) return;
  const compound = wrapped.exec(match[1])?.[1] ?? match[1];
  const name = marker.exec(compound)?.[1];
  if (name) return { name, pattern: value.trim().replace('.' + name, '.') };
}

export function repeatedRelationships(selectors: Config['selectors']) {
  const groups = new Map<string, Map<string, string>>();
  for (const [key, value] of Object.entries(selectors ?? {})) {
    const parts = Array.isArray(value) ? value : [value];
    const selector = parts[parts.length - 1];
    const wrappers = parts.slice(0, -1);
    if (
      typeof selector !== 'string' ||
      !wrappers.every((part) => typeof part === 'string' && part.startsWith('@'))
    )
      continue;
    const result = relationship(selector);
    if (!result) continue;
    const signature = JSON.stringify([...wrappers, result.pattern]);
    const markers = groups.get(signature) ?? new Map<string, string>();
    if (!markers.has(result.name)) markers.set(result.name, key);
    groups.set(signature, markers);
  }

  return Array.from(groups.values())
    .filter((markers) => markers.size > 1)
    .map((markers) => Array.from(markers.values()));
}
