# Codex

Codex loads a project's hooks and its `AGENTS.md` only in a project it trusts, and runs a hook only after it was reviewed. Trust the project, then review each hook with `/hooks`. Do it again after every update of the package that changes a hook: Codex skips a changed hook until it is reviewed.

The commit guard (`factory commit authorize`) runs before every shell command under Codex: Codex cannot filter a hook by its command, so it starts the guard even for a command that neither commits nor pushes, and the guard lets such a command through without reading the project. Review it with `/hooks` like the other guards.
