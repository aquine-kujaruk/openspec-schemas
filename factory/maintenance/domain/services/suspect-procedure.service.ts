import { NeedKind, type EquipmentHoldings, type EquipmentProcedureParams, type InstructionTextParams, type ProcedureNeedParams, type ProcedureRunParams } from "../schemas/procedure-reading.schema.ts";

const PNPM_OWN = new Set(
  "add install i update up upgrade remove rm uninstall un link ln unlink import rebuild rb prune fetch patch patch-commit patch-remove audit list ls outdated why licenses exec run dlx create init publish pack store setup env config get set bin root server deploy doctor approve-builds ignored-builds self-update recursive multi m cat-file cat-index find-hash help".split(
    " ",
  ),
);

const YARN_OWN = new Set(
  "add install remove upgrade up why info init dlx exec node workspace workspaces config cache set plugin pack npm constraints link unlink bin global create version audit outdated list login logout publish import licenses policies autoclean check owner tag team upgrade-interactive help".split(
    " ",
  ),
);

const INTERPRETERS = new Set(["node", "tsx", "bash", "sh"]);

const WORKTREE = /git worktree add/;

export class SuspectProcedureService {
  codeOf(body: string): string[] {
    const code: string[] = [];
    let fenced = false;

    for (const line of body.split("\n")) {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        continue;
      }

      if (fenced) code.push(line);
      else for (const [, span] of line.matchAll(/`([^`]+)`/g)) code.push(span!);
    }

    return code;
  }

  private unknown(token: string): boolean {
    return /[$<>{}*`]/.test(token);
  }

  private unquote(token: string): string {
    return token.replace(/^["']|["']$/g, "");
  }

  private needOf(words: string[]): ProcedureNeedParams | undefined {
    const tokens = words.map((word) => this.unquote(word));
    while (tokens[0] && /^\w+=/.test(tokens[0])) tokens.shift();
    const [head, first, second] = tokens;

    if (!head || tokens.slice(0, 3).some((token) => token && this.unknown(token)))
      return undefined;

    const script = (name?: string): ProcedureNeedParams | undefined =>
      name && !name.startsWith("-") ? { kind: NeedKind.Script, name } : undefined;

    if (head === "pnpm") {
      if (first === "run" || first === "run-script") return script(second);

      if (first === "exec")
        return second && !second.startsWith("-")
          ? { kind: NeedKind.Binary, name: second }
          : undefined;

      return first && !PNPM_OWN.has(first) ? script(first) : undefined;
    }

    if (head === "npm") {
      if (first === "run" || first === "run-script") return script(second);

      return first === "start" || first === "test" ? script(first) : undefined;
    }

    if (head === "yarn") {
      if (first === "run") return script(second);

      return first && !YARN_OWN.has(first) ? script(first) : undefined;
    }

    if (head === "npx") {
      // A flag may take a package (`-p`), and a package at a version is fetched: neither is judged.
      if (!first || first.startsWith("-") || first.lastIndexOf("@") > 0)
        return undefined;

      return { kind: NeedKind.Binary, name: first };
    }

    if (INTERPRETERS.has(head))
      return first && !first.startsWith("-")
        ? { kind: NeedKind.File, path: first }
        : undefined;

    if (head.startsWith("./")) return { kind: NeedKind.File, path: head };

    return undefined;
  }

  runsOf(body: string): ProcedureRunParams[] {
    return this.codeOf(body).flatMap((code) =>
      code
        .replace(/^\s*\$\s+/, "")
        .split(/&&|\|\||;|\|/)
        .map((part) => part.trim().split(/\s+/).filter(Boolean))
        .flatMap((words) => {
          const need = this.needOf(words);

          return need ? [{ command: words.join(" "), need }] : [];
        }),
    );
  }

  private lacks(need: ProcedureNeedParams, has: EquipmentHoldings): string | undefined {
    if (need.kind === NeedKind.Script)
      return has.scripts.has(need.name)
        ? undefined
        : `no package.json has the script ${need.name}`;

    if (need.kind === NeedKind.Binary)
      return has.binaries(need.name)
        ? undefined
        : `no node_modules/.bin has the binary ${need.name}`;

    return has.file(need.path)
      ? undefined
      : `the repository has no file ${need.path}`;
  }

  /** The texts that tell an agent to start or merge a phase, or to cut its worktree, which the factory does now. */
  buildsByHand(texts: InstructionTextParams[]): string[] {
    return texts.flatMap(({ named, file, body }) => {
      const command = /factory stage (?:start|merge)\b/.exec(body)?.[0]
        ?? body.split(/\n\s*\n/).find((paragraph) => /\bphase/i.test(paragraph) && WORKTREE.test(paragraph))?.match(WORKTREE)?.[0];

      return command ? [`${named} (${file}) tells an agent to run ${command} for a phase: the workflow factory-implement does it, so take that step out`] : [];
    });
  }

  suspectsOf(
    procedures: Map<string, EquipmentProcedureParams>,
    has: EquipmentHoldings,
  ): string[] {
    return [...procedures].flatMap(([slug, { file, body }]) =>
      this.runsOf(body).flatMap(({ command, need }) => {
        const missing = this.lacks(need, has);

        return missing
          ? [`the procedure ${slug} (${file}) runs ${command} and ${missing}`]
          : [];
      }),
    );
  }
}
