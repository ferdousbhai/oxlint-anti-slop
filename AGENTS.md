# oxlint-anti-slop

Zero-dependency Oxlint JS plugin catching TypeScript shortcuts and unsafe type workarounds.

## Commands

- `npm run build` - compile `src/` into committed `dist/` output.
- `npm run check` - run `tsc --noEmit`, `scripts/check-dist.mjs`, and `oxlint --deny-warnings`.
- `npm test` - run `node --test test/*.test.mjs`.

## Rules

- Keep `dist/` free of external runtime imports and in sync with `src/` (`npm run build` then `npm run check`).
- Register every exported rule in `oxlint.json` and document it accurately in `README.md`.
- Reset per-file rule state inside `Program()` since Oxlint `createOnce` reuses listeners across files.
- Keep README and error-message copy clean (`slop-detector . --max-warnings=0`).
- Commit directly to `main`, push, and watch GitHub Actions until green.
