@AGENTS.md
@.agents/rules/graphify.md

## Claude Code notes

Antigravity and Claude Code share this repository. Shared guidance belongs in `AGENTS.md`,
`.agents/rules/` and `.agents/skills/`; only Claude-specific notes belong here.

- `.claude/skills/` is generated from `.agents/skills/`. Never edit it by hand: edit the source skill,
  then run `npm run agents:sync`.
- Add a line above for each new always-on rule in `.agents/rules/`.
- Some skills name Antigravity tools. Use the Claude Code equivalent (`update_steps` is your task
  list).
