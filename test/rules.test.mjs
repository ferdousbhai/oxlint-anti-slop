import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const OXLINT = join(ROOT, "node_modules/.bin/oxlint");
const scratchDirs = [];

function makeSandbox(config) {
  const dir = mkdtempSync(join(tmpdir(), "oxlint-anti-slop-test-"));
  scratchDirs.push(dir);
  const pkgDir = join(dir, "node_modules/@ferdousbhai/oxlint-anti-slop");
  mkdirSync(pkgDir, { recursive: true });
  cpSync(join(ROOT, "dist"), join(pkgDir, "dist"), { recursive: true });
  cpSync(join(ROOT, "oxlint.json"), join(pkgDir, "oxlint.json"));
  cpSync(join(ROOT, "package.json"), join(pkgDir, "package.json"));
  writeFileSync(join(dir, ".oxlintrc.json"), JSON.stringify(config, null, 2));
  return dir;
}

function lintSnippet(dir, filename, code) {
  const file = join(dir, filename);
  writeFileSync(file, code);
  const result = spawnSync(OXLINT, ["--format=json", file], {
    cwd: dir,
    encoding: "utf8",
  });
  const parsed = JSON.parse(result.stdout || "{}");
  return {
    status: result.status,
    stderr: result.stderr,
    codes: (parsed.diagnostics ?? []).map((d) => d.code),
  };
}

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});

test("oxlint.json preset registers every exported rule", async () => {
  const plugin = (await import("../dist/index.js")).default;
  const preset = JSON.parse(readFileSync(join(ROOT, "oxlint.json"), "utf8"));
  const exported = Object.keys(plugin.rules).sort();
  const configured = Object.keys(preset.rules)
    .map((key) => key.replace(/^anti-slop\//, ""))
    .sort();
  assert.deepEqual(configured, exported);
  assert.equal(exported.length, 15);
});

test("extends preset works from node_modules with zero external runtime deps and fires all 15 rules", () => {
  const dir = makeSandbox({
    extends: ["./node_modules/@ferdousbhai/oxlint-anti-slop/oxlint.json"],
  });

  const cases = [
    [
      "anti-slop(no-chained-type-assertions)",
      "export const a = (1 as unknown as string);\n",
    ],
    [
      "anti-slop(no-conditional-empty-object-spread)",
      "export const b = (ok: boolean) => ({ ...(ok ? { x: 1 } : {}) });\n",
    ],
    [
      "anti-slop(no-known-value-widening)",
      "const n = 1; export const c = n as unknown;\n",
    ],
    [
      "anti-slop(no-module-mocking)",
      'import { vi } from "vitest"; vi.mock("./db");\n',
    ],
    [
      "anti-slop(no-object-parameters)",
      "export function d(input: object) { return input; }\n",
    ],
    [
      "anti-slop(no-reflect-apply)",
      "export const e = Reflect.apply(Math.max, null, [1, 2]);\n",
    ],
    [
      "anti-slop(no-reflect-get)",
      'export const f = Reflect.get({ a: 1 }, "a");\n',
    ],
    [
      "anti-slop(no-runtime-typeof)",
      'export const g = (x: string | number) => typeof x === "string";\n',
    ],
    [
      "anti-slop(no-shape-in-symbol-names)",
      "export interface UserShape { id: string }\n",
    ],
    [
      "anti-slop(no-unknown-parameters)",
      "export function h(input: unknown) { return String(input); }\n",
    ],
    [
      "anti-slop(no-unknown-returns)",
      "export function i(): unknown { return 1; }\n",
    ],
    [
      "anti-slop(no-unknown-type-aliases)",
      "export type AnyVal = unknown;\n",
    ],
    [
      "anti-slop(no-unsafe-dictionary-type)",
      "export type Bag = Record<string, unknown>;\n",
    ],
    [
      "anti-slop(no-widen-then-assert)",
      "const raw: unknown = 42; // SAFETY: test\nexport const j = raw as number;\n",
    ],
    [
      "anti-slop(require-safety-comment-for-type-assertion)",
      "export function k(x: string | number) { return x as string; }\n",
    ],
  ];

  for (const [index, [expectedCode, snippet]] of cases.entries()) {
    const out = lintSnippet(dir, `case-${index}.ts`, snippet);
    assert.equal(out.status, 1, `${expectedCode} should fail: ${out.stderr}`);
    assert.ok(
      out.codes.includes(expectedCode),
      `expected ${expectedCode}, got ${JSON.stringify(out.codes)}`,
    );
  }

  const clean = lintSnippet(
    dir,
    "clean.ts",
    `export interface User { id: string; age: number }\n` +
      `export const sample = { id: "u1", age: 30 } as const;\n` +
      `export function greet(user: User): string { return user.id; }\n`,
  );
  assert.equal(clean.status, 0, `clean file failed: ${JSON.stringify(clean)}`);
  assert.deepEqual(clean.codes, []);
});
