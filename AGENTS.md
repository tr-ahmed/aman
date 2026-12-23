<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Workflow Rule: Local Test, Fix & Git Push

For every requested change or feature in this repository:
1. Implement the requested change cleanly.
2. Test it thoroughly locally (`npx tsc --noEmit`, `npm run lint`, and live verification on `http://localhost:3000` when UI/behavior changes).
3. Fix any TypeScript, lint, runtime, console, or visual issues discovered during local testing.
4. Once verified clean locally with zero errors, commit the changes with a clear commit message and push to `origin/main`.
