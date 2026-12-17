<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 1take Studio releases

Every public Studio version requires dated Polish and English release notes. Sync `scripts/studio/releases.json`, its generator and the installer from the Studio repository with `Tools/site.sh`. Keep older releases. Run `npm run changelog` to regenerate the history in `src/app/landing.html` and update the bilingual feature list when capabilities change. Run `npm run build` and verify `#changelog`, `#features` and the download before publishing.
