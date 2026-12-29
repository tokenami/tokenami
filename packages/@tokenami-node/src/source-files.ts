import type { Config } from '@tokenami/config';
import glob from 'fast-glob';
import * as fs from 'fs';
import micromatch from 'micromatch';
import { posix } from 'node:path';
import * as pathe from 'pathe';

/* -------------------------------------------------------------------------------------------------
 * findSourceFiles
 * -----------------------------------------------------------------------------------------------*/

async function findSourceFiles(cwd: string, config: Config) {
  const matches = createSourceMatcher(cwd, config);
  // First use breaks cascade ties. Walk one directory at a time in name order
  // so async completion cannot reorder siblings. A global sort would also
  // reorder explicit files, glob roots and parent files relative to children.
  // Prune excluded directories during discovery, then apply the same path
  // predicate used for editor buffers and live CSS updates.
  const candidates = glob.sync([...config.include], {
    cwd,
    ignore: [...(config.exclude ?? [])],
    fs: { readdirSync: readDirectory },
  });
  return candidates.filter(matches);
}

function readDirectory(path: string): string[];
function readDirectory(path: string, options: { withFileTypes: true }): fs.Dirent[];
function readDirectory(path: string, options?: { withFileTypes: true }) {
  if (!options) return fs.readdirSync(path).sort();
  return fs
    .readdirSync(path, options)
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/* -------------------------------------------------------------------------------------------------
 * createSourceMatcher
 * -----------------------------------------------------------------------------------------------*/

// Use fast-glob's expanded patterns and matching engine without walking the
// filesystem. Editor buffers may not have been saved yet.
function createSourceMatcher(cwd: string, config: Config) {
  const tasks = glob.generateTasks([...config.include], {
    cwd,
    ignore: [...(config.exclude ?? [])],
  });
  // Normalize .. against the same root as file paths. Preserve glob escapes
  // such as \[id\] by using POSIX operations on patterns.
  const directory = pathe.resolve(cwd);
  const root = glob.escapePath(directory);
  function compile(pattern: string, dot = false) {
    const absolute = pathe.isAbsolute(pattern)
      ? posix.normalize(pattern)
      : posix.join(root, pattern);
    return micromatch.makeRe(absolute, { dot });
  }

  // Direct file exclusions apply to every task. Directory exclusions only
  // prune directories that fast-glob visits below a task's starting point.
  const negative = tasks[0]?.negative ?? [];
  const exclusions = negative.map((pattern) => pattern.replace(/\/+$/, '')).filter(Boolean);
  const excluded = exclusions.map((pattern) => compile(pattern, true));
  const directories = exclusions.filter((pattern) => {
    const name = posix.basename(pattern);
    return !glob.isDynamicPattern(name);
  });
  const pruned = directories.map((pattern) => compile(`${pattern}/**`, true));

  const groups = tasks.map((task) => {
    const base = pathe.resolve(cwd, task.base);
    return {
      included: task.positive.map((pattern) => compile(pattern)),
      pruned: task.dynamic ? pruned.filter((regex) => !regex.test(base)) : [],
    };
  });

  return (fileName: string) => {
    const path = pathe.resolve(cwd, fileName);
    const matches = (regex: RegExp) => regex.test(path);
    if (excluded.some(matches)) return false;
    return groups.some((group) => group.included.some(matches) && !group.pruned.some(matches));
  };
}

/* -------------------------------------------------------------------------------------------------
 * isCheckableSource
 * -----------------------------------------------------------------------------------------------*/

function isCheckableSource(fileName: string) {
  return !/\.d\.[cm]?ts$/i.test(fileName) && !/(^|[\\/])node_modules[\\/]/.test(fileName);
}

/* ---------------------------------------------------------------------------------------------- */

export { findSourceFiles, createSourceMatcher, isCheckableSource };
