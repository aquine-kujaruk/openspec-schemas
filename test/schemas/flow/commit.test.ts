import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

type Handler = { type: string; command: string; if?: string };
type Entry = { matcher?: string; hooks: Handler[] };

const preToolUse = (): Entry[] =>
  (JSON.parse(read("schemas/shared/hooks/guards.json")) as { hooks: { PreToolUse: Entry[] } }).hooks.PreToolUse;

const commandsOn = (matcher: string): string[] =>
  preToolUse()
    .filter((entry) => entry.matcher === matcher)
    .flatMap((entry) => entry.hooks.map((handler) => handler.command));

// Spec flow/commit: Requirement "Every agent's git commands pass the commit guard".
// Claude Code and Codex both receive schemas/shared/hooks/guards.json (APM writes it to .claude/settings.json and .codex/hooks.json).
const matcherOf = { shell: "Bash", edit: "Edit|Write|MultiEdit|NotebookEdit" } as const;

describe("Rule: Every agent's git commands pass the commit guard", () => {
  it.each([
    { agent: "claude", guard: "factory commit authorize", tool: "shell" },
    { agent: "codex", guard: "factory commit authorize", tool: "shell" },
    { agent: "claude", guard: "factory write authorize", tool: "edit" },
    { agent: "codex", guard: "factory write authorize", tool: "edit" },
  ] as const)("the guards for `$agent` call `$guard` on `$tool`", ({ guard, tool }) => {
    expect(commandsOn(matcherOf[tool])).toContain(`pnpm exec ${guard}`);
  });
});

// Spec flow/commit: Requirement "The flow instruction says what to do when the commit guard refuses".
describe("Rule: The flow instruction says what to do when the commit guard refuses", () => {
  const instruction = read("schemas/shared/instructions/flow.md");

  it("the flow instruction tells the agent what to do with a refused file", () => {
    expect(instruction).toContain("a commit guard lets into a commit or a push only files the project has a place for");
    expect(instruction).toContain("leave it out of the commit and delete it if it is scratch output, or ask the person where it belongs");
    expect(instruction).toContain("never bypass it");
  });
});
