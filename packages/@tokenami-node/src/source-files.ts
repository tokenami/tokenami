import type { Config } from '@tokenami/config';
import glob from 'fast-glob';
import * as fs from 'fs';
import micromatch from 'micromatch';
import * as pathe from 'pathe';

function sourcePatterns(cwd: string, config: Config) {
  const include = [...config.include];
  const options = { cwd, ignore: [...(config.exclude ?? [])] };
  return { include, options };
}

function readDirectory(path: string): string[];
function readDirectory(path: string, options: { withFileTypes: true }): fs.Dirent[];
function readDirectory(path: string, options?: { withFileTypes: true }) {
  if (!options) return fs.readdirSync(path).sort();
  return fs
    .readdirSync(path, options)
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

export async function findSourceFiles(cwd: string, config: Config) {
  const { include, options } = sourcePatterns(cwd, config);
  const matches = createSourceMatcher(cwd, config);
  // First use breaks cascade ties. Walk one directory at a time in name order
  // so async completion cannot reorder siblings. A global sort would also
  // reorder explicit files, glob roots and parent files relative to children.
  // Prune excluded directories during discovery, then apply the same path
  // predicate used for editor buffers and live CSS updates.
  const candidates = glob.sync(include, {
    ...options,
    fs: { readdirSync: readDirectory },
  });
  return candidates.filter(matches);
}

// Use fast-glob's expanded patterns and matching engine without walking the
// filesystem. Editor buffers may not have been saved yet.
export function createSourceMatcher(cwd: string, config: Config) {
  const { include, options } = sourcePatterns(cwd, config);
  const tasks = glob.generateTasks(include, options);
  function compile(patterns: string[], dot: boolean) {
    const matchers = patterns.map((pattern) => {
      const absolute = pathe.isAbsolute(pattern);
      const regex = micromatch.makeRe(pattern, { dot });
      return (path: string, relative: string) => regex.test(absolute ? path : relative);
    });
    return (path: string, relative: string) => matchers.some((match) => match(path, relative));
  }
  const included = compile(
    tasks.flatMap((task) => task.positive),
    false
  );
  // Every task shares the same exclusions, including negated include patterns.
  // A literal directory exclusion prunes its descendants during traversal.
  // Apply it to individual buffers and explicitly listed files as well.
  const exclusions = (tasks[0]?.negative ?? []).map((pattern) =>
    glob.isDynamicPattern(pathe.basename(pattern)) ? pattern : pathe.join(pattern, '**')
  );
  const excluded = compile(exclusions, true);
  return (fileName: string) => {
    const path = pathe.resolve(cwd, fileName);
    const relative = pathe.relative(cwd, path);
    return included(path, relative) && !excluded(path, relative);
  };
}
