import { readdirSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = join(root, "dist");

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out.sort();
}

const EXTERNAL_IMPORT =
  /(?:^|\n)\s*(?:import|export)\b[^\n]*?\bfrom\s+["']([^."'][^"']*)["']|(?:^|\n)\s*import\s+["']([^."'][^"']*)["']|\b(?:import|require)\s*\(\s*["']([^."'][^"']*)["']/g;

// Ensure compiled dist/ carries zero external runtime imports.
for (const file of listFiles(distDir)) {
  const source = readFileSync(file, "utf8");
  const bad = [...source.matchAll(EXTERNAL_IMPORT)].map((m) => m[1] ?? m[2] ?? m[3]);
  if (bad.length > 0) {
    console.error(`${relative(root, file)} has external runtime import: ${bad.join(", ")}`);
    process.exit(1);
  }
}

// Rebuild into a temporary directory and verify dist/ matches committed output.
const scratch = mkdtempSync(join(tmpdir(), "oxlint-anti-slop-dist-"));
try {
  const tsc = spawnSync(
    join(root, "node_modules/.bin/tsc"),
    ["-p", join(root, "tsconfig.json"), "--outDir", scratch],
    { encoding: "utf8" },
  );
  if (tsc.status !== 0) {
    console.error(tsc.stdout || tsc.stderr);
    process.exit(tsc.status ?? 1);
  }
  const actual = listFiles(distDir).map((f) => relative(distDir, f));
  const expected = listFiles(scratch).map((f) => relative(scratch, f));
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    console.error("dist/ file list is out of sync with src/. Run `npm run build`.");
    process.exit(1);
  }
  for (const rel of expected) {
    if (readFileSync(join(distDir, rel), "utf8") !== readFileSync(join(scratch, rel), "utf8")) {
      console.error(`dist/${rel} is out of sync with src/. Run \`npm run build\`.`);
      process.exit(1);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
