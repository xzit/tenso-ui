import Sqids from "sqids";

/**
 * Page presets: a page is a list of registry block ids, encoded with sqids
 * into a short code like "GpU5c2" that the site builder hands out and
 * `tenso add page` installs. Nothing is stored on the server; the code is
 * the whole preset.
 *
 * Layout of the numbers: [formatVersion, blockId, blockId, ...]. The theme is
 * not part of it: it comes from the project (wireframe.json, global CSS) or
 * from `--theme`.
 *
 * Everything here is part of the public contract once codes are shared:
 * changing the alphabet, the minimum length or the sqids version (whose
 * blocklist affects encodings) breaks every code already out there.
 */

/** Current layout of the numbers inside a preset code. */
export const PRESET_FORMAT_VERSION = 1;
export const PRESET_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export const PRESET_MIN_LENGTH = 6;
/** Upper bound on blocks per page, to reject codes that would install half the registry. */
export const PRESET_MAX_BLOCKS = 40;

const sqids = new Sqids({ alphabet: PRESET_ALPHABET, minLength: PRESET_MIN_LENGTH });

export interface DecodedPreset {
  /** Format version the code was written with. */
  version: number;
  /** Registry ids, in page order. The same id may repeat. */
  ids: number[];
}

function assertIds(ids: number[]) {
  if (ids.length === 0) throw new Error("A preset needs at least one block.");
  if (ids.length > PRESET_MAX_BLOCKS) throw new Error(`A preset can have at most ${PRESET_MAX_BLOCKS} blocks.`);
  for (const id of ids) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error(`Invalid registry id ${id}: ids are positive integers.`);
  }
}

/** Encodes registry ids (page order) into a preset code. */
export function encodePreset(ids: number[]): string {
  assertIds(ids);
  return sqids.encode([PRESET_FORMAT_VERSION, ...ids]);
}

/**
 * Decodes a preset code. Rejects codes that aren't canonical (sqids can
 * decode random text into numbers, so the code must re-encode to itself),
 * and codes written by a newer format than this CLI knows.
 */
export function decodePreset(code: string): DecodedPreset {
  const trimmed = code.trim();
  const invalid = new Error(`"${code}" isn't a valid preset code.`);
  if (trimmed.length < PRESET_MIN_LENGTH || [...trimmed].some((char) => !PRESET_ALPHABET.includes(char))) {
    throw invalid;
  }
  const numbers = sqids.decode(trimmed);
  if (numbers.length < 2 || sqids.encode(numbers) !== trimmed) throw invalid;

  const [version, ...ids] = numbers as [number, ...number[]];
  if (version < 1) throw invalid;
  if (version > PRESET_FORMAT_VERSION) {
    throw new Error(
      `"${code}" uses preset format ${version}, newer than this version of tenso/ui knows. Update the CLI.`,
    );
  }
  assertIds(ids);
  return { version, ids };
}

/**
 * Encodes item names into a preset code with a name → id map (the
 * registry's ids.json or index). For the site builder and tests.
 */
export function encodePresetFromNames(names: string[], idByName: Record<string, number>): string {
  return encodePreset(
    names.map((name) => {
      const id = idByName[name];
      if (id === undefined) throw new Error(`"${name}" has no registry id.`);
      return id;
    }),
  );
}
