import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/** One entry of `compilerOptions.paths`, with its targets made absolute. */
export interface PathMapping {
  pattern: string;
  targets: string[];
}

export interface ProjectPaths {
  /** Config file the mappings came from, relative to the project, or null when none was found. */
  source: string | null;
  mappings: PathMapping[];
}

interface LoadedTsconfig {
  baseUrl?: string;
  paths?: Record<string, string[]>;
  pathsDir?: string;
  references: string[];
}

/**
 * Parses JSON with comments and trailing commas, the way tsconfig.json is
 * usually written.
 */
export function parseJsonc(text: string): unknown {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      out += char;
      if (char === "\\") {
        out += text[++i] ?? "";
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      out += char;
    } else if (char === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (char === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i++;
    } else {
      out += char;
    }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

function isFile(file: string) {
  return existsSync(file) && statSync(file).isFile();
}

function resolveConfigFile(from: string, ref: string): string | null {
  const candidate = path.resolve(path.dirname(from), ref);
  if (isFile(candidate)) return candidate;
  if (isFile(`${candidate}.json`)) return `${candidate}.json`;
  if (isFile(path.join(candidate, "tsconfig.json"))) return path.join(candidate, "tsconfig.json");
  return null;
}

/**
 * Reads a tsconfig/jsconfig and the local files it extends. `extends` that
 * point at a package (e.g. "astro/tsconfigs/strict") are skipped: they
 * don't declare project path aliases.
 */
function loadTsconfig(file: string, seen = new Set<string>()): LoadedTsconfig {
  if (seen.has(file)) return { references: [] };
  seen.add(file);

  let json: {
    extends?: string | string[];
    compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
    references?: { path?: string }[];
  };
  try {
    json = parseJsonc(readFileSync(file, "utf-8")) as typeof json;
  } catch {
    return { references: [] };
  }

  const dir = path.dirname(file);
  let merged: LoadedTsconfig = { references: [] };
  const parents = typeof json.extends === "string" ? [json.extends] : (json.extends ?? []);
  for (const parent of parents) {
    if (!parent.startsWith(".")) continue;
    const parentFile = resolveConfigFile(file, parent);
    if (!parentFile) continue;
    const loaded = loadTsconfig(parentFile, seen);
    merged = {
      baseUrl: loaded.baseUrl ?? merged.baseUrl,
      paths: loaded.paths ?? merged.paths,
      pathsDir: loaded.paths ? loaded.pathsDir : merged.pathsDir,
      references: [],
    };
  }

  const options = json.compilerOptions ?? {};
  if (options.baseUrl) merged.baseUrl = path.resolve(dir, options.baseUrl);
  if (options.paths) {
    merged.paths = options.paths;
    merged.pathsDir = dir;
  }
  merged.references = (json.references ?? [])
    .map((ref) => (ref.path ? resolveConfigFile(file, ref.path) : null))
    .filter((ref): ref is string => ref !== null);
  return merged;
}

function toMappings(config: LoadedTsconfig): PathMapping[] {
  if (!config.paths) return [];
  // Like TypeScript: targets are relative to baseUrl when set, otherwise to the file that declares `paths`.
  const base = config.baseUrl ?? config.pathsDir!;
  return Object.entries(config.paths).map(([pattern, targets]) => ({
    pattern,
    targets: targets.map((target) => path.resolve(base, target)),
  }));
}

/**
 * Finds the project's import aliases in tsconfig.json or jsconfig.json.
 * When tsconfig.json has no `paths` but references other configs (the
 * Vite default, with tsconfig.app.json), those are checked too.
 */
export function readProjectPaths(cwd: string): ProjectPaths {
  for (const name of ["tsconfig.json", "jsconfig.json"]) {
    const file = path.join(cwd, name);
    if (!isFile(file)) continue;
    const config = loadTsconfig(file);
    if (config.paths) return { source: name, mappings: toMappings(config) };
    for (const reference of config.references) {
      const referenced = loadTsconfig(reference);
      if (referenced.paths) {
        return { source: path.relative(cwd, reference), mappings: toMappings(referenced) };
      }
    }
  }
  return { source: null, mappings: [] };
}

/**
 * Resolves an import specifier like "@/components/ui" to an absolute path
 * using the path mappings, picking the longest matching prefix as
 * TypeScript does. Returns null when no mapping matches.
 */
export function resolveWithMappings(specifier: string, mappings: PathMapping[]): string | null {
  let best: { mapping: PathMapping; captured: string; prefixLength: number } | null = null;

  for (const mapping of mappings) {
    const star = mapping.pattern.indexOf("*");
    if (star === -1) {
      if (specifier === mapping.pattern && (!best || mapping.pattern.length > best.prefixLength)) {
        best = { mapping, captured: "", prefixLength: mapping.pattern.length };
      }
      continue;
    }
    const prefix = mapping.pattern.slice(0, star);
    const suffix = mapping.pattern.slice(star + 1);
    if (
      specifier.startsWith(prefix) &&
      specifier.endsWith(suffix) &&
      specifier.length >= prefix.length + suffix.length &&
      (!best || prefix.length > best.prefixLength)
    ) {
      best = {
        mapping,
        captured: specifier.slice(prefix.length, specifier.length - suffix.length),
        prefixLength: prefix.length,
      };
    }
  }

  const target = best?.mapping.targets[0];
  if (!best || !target) return null;
  return target.replace("*", best.captured);
}

/**
 * The alias prefix the project uses for its own files, e.g. "@/" for
 * `"@/*": ["./src/*"]`, and the directory it points to. Prefers "@/" and
 * otherwise takes the first wildcard alias that maps inside the project.
 */
export function detectAliasPrefix(cwd: string, paths = readProjectPaths(cwd)): { prefix: string; dir: string } | null {
  const root = path.resolve(cwd);
  const candidates = paths.mappings
    .filter((mapping) => mapping.pattern.endsWith("/*") && mapping.targets[0]?.endsWith("*"))
    .map((mapping) => ({
      prefix: mapping.pattern.slice(0, -1),
      dir: path.dirname(mapping.targets[0]!.slice(0, -1) + "x"),
    }))
    .filter(({ dir }) => !path.relative(root, dir).startsWith(".."));
  return candidates.find(({ prefix }) => prefix === "@/") ?? candidates[0] ?? null;
}
