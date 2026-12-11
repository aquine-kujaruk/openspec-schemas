---
description: Every change to this project enters through a phase of the factory
---

This project changes through five skills:

- `plan` when the person wants something to change: behaviour, code, a standing decision or a procedure. A small change starts there too. It opens each change with the schema the intention calls for; `pnpm exec factory process list` lists the ones this project has. Its last question is the person's approval, and an approved plan goes straight on to the implementation the project configures.
- `implement` to build a change the person approved and validation reports ready. Product code is written by this skill.
- `verify` when a change has no task left, and `archive` when it is verified.
- `feedback` when the person corrects a change that is open, or when a guard, `verify` or `archive` sends one back.

Plan and build each change in a git worktree of its own, on the change's branch, and work only there. Never switch the branch of a checkout another session may be using: when the checkout you started in is not on your change's branch, create a worktree instead, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. In a new worktree, run `pnpm install` and `pnpm exec factory equipment inspect --fix` first; they restore what git does not carry. Once `archive` reports the change archived and its pull request is merged into `main`, remove the worktree and its branch (`git worktree remove`, `git branch -d`, `git worktree prune`) and run `git pull --ff-only` in the original checkout.

A question that changes nothing needs no skill. A write guard lets product code through only for a change the `implement` skill has started and keeps the harness as it was installed; a commit guard lets into a commit or a push only files the project has a place for, and never tool scratch output; a completion gate holds a turn that would leave a change in implementation failing its checks. When the commit guard refuses a file, leave it out of the commit and delete it if it is scratch output, or ask the person where it belongs; never bypass it. When any guard sends you back, do what it says: the way forward is one of the five skills.

Open changes live where `artifacts` in `factory.config.ts` says: in the project's folder, the default, or in GitHub, where each plan is an issue and each of its phases a sub-issue. In a GitHub project the files of an open change are a working copy git ignores, so what is only there is lost: `pnpm exec factory artifact publish <change>` writes them to GitHub after every update, `pnpm exec factory artifact fetch <change|number>` brings them into a checkout, and `pnpm exec factory work-order take [<change>]` takes an approved plan to build it.

A change holds only the artifacts and records its schema declares. Ask the person where a file belongs when the schema gives it no place.

Before you show the person an artifact of `openspec/` (a plan, a delta spec, a decision, a runbook, a consolidated spec, a spike), run `pnpm exec factory artifact read <paths…>`. When it names copies, hand every stale one to a subagent on a small, fast model at low or medium effort: it writes each copy in the language of its path, translating the prose and code comments and keeping in English the code, identifiers, file and repository names, tags such as `@by:person`, the keywords SHALL, MUST, GIVEN, WHEN, THEN and AND, the Markdown headings' keywords (`### Requirement:`, `#### Scenario Outline:`) and the `<!-- step -->` comments, and pointing each link to another artifact at that artifact's copy. The copy of an HTML spike translates only the text the page shows and keeps its markup, styles and scripts. A spike it reports `as is` (an image, an audio or a video) is linked as it is. Then run `pnpm exec factory artifact read --written <paths…>` and link the copies instead of the artifacts. When it names none, show the artifacts as they are. Never write a translation in the project.
