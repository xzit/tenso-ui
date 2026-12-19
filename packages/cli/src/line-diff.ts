export interface DiffLine {
  kind: " " | "-" | "+";
  text: string;
}

/**
 * Line diff based on the longest common subsequence. Registry files are a few
 * hundred lines at most, so the O(n·m) table is fine and avoids a dependency.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split("\n");
  const b = after.split("\n");
  const rows = a.length + 1;
  const cols = b.length + 1;
  const lcs = new Uint32Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i * cols + j] =
        a[i] === b[j] ? lcs[(i + 1) * cols + j + 1] + 1 : Math.max(lcs[(i + 1) * cols + j], lcs[i * cols + j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ kind: " ", text: a[i] });
      i++;
      j++;
    } else if (lcs[(i + 1) * cols + j] >= lcs[i * cols + j + 1]) {
      out.push({ kind: "-", text: a[i++] });
    } else {
      out.push({ kind: "+", text: b[j++] });
    }
  }
  while (i < a.length) out.push({ kind: "-", text: a[i++] });
  while (j < b.length) out.push({ kind: "+", text: b[j++] });
  return out;
}

/** Formats a diff as unified hunks with `context` unchanged lines around each change. */
export function formatUnifiedDiff(lines: DiffLine[], context = 3): string {
  const changed = lines.map((line, index) => (line.kind === " " ? -1 : index)).filter((index) => index >= 0);
  if (changed.length === 0) return "";

  const ranges: [start: number, end: number][] = [];
  for (const index of changed) {
    const start = Math.max(0, index - context);
    const end = Math.min(lines.length - 1, index + context);
    const last = ranges[ranges.length - 1];
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }

  const hunks: string[] = [];
  for (const [start, end] of ranges) {
    let oldLine = 1;
    let newLine = 1;
    for (let k = 0; k < start; k++) {
      if (lines[k].kind !== "+") oldLine++;
      if (lines[k].kind !== "-") newLine++;
    }
    const slice = lines.slice(start, end + 1);
    const oldCount = slice.filter((line) => line.kind !== "+").length;
    const newCount = slice.filter((line) => line.kind !== "-").length;
    hunks.push(
      `@@ -${oldLine},${oldCount} +${newLine},${newCount} @@\n` + slice.map((line) => line.kind + line.text).join("\n"),
    );
  }
  return hunks.join("\n");
}
