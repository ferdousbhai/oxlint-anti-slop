# oxlint-anti-slop

Zero-dependency Oxlint JS plugin that blocks LLM TypeScript shortcuts: chained type assertions, `unknown` widening, unsafe dictionary types, `Reflect.get`/`Reflect.apply`, `vi.mock`/`jest.mock`, runtime `typeof` guards in application code, and unjustified `as` assertions.

## Install

Pin a release tag from GitHub:

```bash
pnpm add -D oxlint github:ferdousbhai/oxlint-anti-slop#v1.1.0
```

## Configure

Extend the bundled preset in `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "extends": ["./node_modules/@ferdousbhai/oxlint-anti-slop/oxlint.json"]
}
```

Or register the plugin directly:

```json
{
  "jsPlugins": [
    {
      "name": "anti-slop",
      "specifier": "@ferdousbhai/oxlint-anti-slop"
    }
  ],
  "rules": {
    "anti-slop/no-chained-type-assertions": "error"
  }
}
```

## Rules

| Rule | Blocks |
|---|---|
| `anti-slop/no-chained-type-assertions` | Chained `as` or angle-bracket assertions (`x as unknown as T`) |
| `anti-slop/no-conditional-empty-object-spread` | `...(cond ? { a } : {})` conditional spreads |
| `anti-slop/no-known-value-widening` | Widening a known typed value to `unknown`, `object`, or a broad dictionary/object type |
| `anti-slop/no-module-mocking` | `vi.mock`, `vi.doMock`, `jest.mock`, `jest.unstable_mockModule` |
| `anti-slop/no-object-parameters` | `object` / `Object` parameter types |
| `anti-slop/no-reflect-apply` | `Reflect.apply(...)` |
| `anti-slop/no-reflect-get` | `Reflect.get(...)` |
| `anti-slop/no-runtime-typeof` | Runtime `typeof` checks on application values (allows unshadowed JS runtime/SSR globals like `window` or `process`) |
| `anti-slop/no-shape-in-symbol-names` | Filler `Shape` in symbol names |
| `anti-slop/no-silent-catch` | Empty `catch {}` blocks without an explanatory comment |
| `anti-slop/no-unknown-parameters` | `unknown` parameter annotations (except `cause` and TypeScript type-guard predicates) |
| `anti-slop/no-unknown-returns` | `unknown` / `Promise<unknown>` return annotations |
| `anti-slop/no-unknown-type-aliases` | `type Foo = unknown` aliases |
| `anti-slop/no-unsafe-dictionary-type` | `Record<string, unknown>` / `{ [key: string]: unknown }` |
| `anti-slop/no-widen-then-assert` | Widening a variable then asserting it back |
| `anti-slop/require-disable-comment-reason` | Blanket or unexplained `oxlint-disable` / `eslint-disable` comments |
| `anti-slop/require-safety-comment-for-type-assertion` | Non-const `as` assertions without a `// SAFETY:` explanation |

## Development

```bash
npm ci
npm run build
npm run check
npm test
```
