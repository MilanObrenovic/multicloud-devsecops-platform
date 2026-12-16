<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Quill rules

- Use Bun: `bun install`, `bun run <script>`, `bunx <tool>`. Never npm, npx, yarn or pnpm.
- Database: Drizzle schema in `src/db/schema.ts`; generate migrations with `bun run db:generate`
  and review the SQL. Database code lives in server-only modules.
- Server state on the client: TanStack Query with the key factory and options in
  `src/lib/notes/queries.ts`. Mutations update the cache optimistically and roll back on error.
- Use shadcn/ui components from `@/components/ui` for every UI element. Add new ones with
  `bunx shadcn@latest add <component>`; never hand-roll primitives or add another UI library.
- Style with Tailwind utilities and theme tokens only; no CSS modules, no hard-coded colours.
- This shadcn setup uses Base UI: compose with the `render` prop, not Radix's `asChild`.
- Tests: every source change comes with a test change next to the file (`*.test.ts(x)`,
  `*.int.test.ts`) or in `e2e/`. Follow `.claude/skills/testing/SKILL.md`. Run `bun run test`,
  `bun run test:integration` and, for UI or route changes, `bun run test:e2e`.
