import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { consolidated, digestOf, writeEvidence } from "../../../plant.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { StandardizationRepositoryImplementation } from "../../infrastructure/repository-implementations/standardization.repository-implementation.ts";
import { block, change, commitAll, fakeGithub, scratchProject, write } from "../../../../test/schemas/support/factory-fixtures.ts";

const { capture, self } = new ProcessAdapter();

// The command judges each plan with a model on this machine.
const decisionModel = await startDecisionModel();
Object.assign(process.env, decisionModel.environment);

afterAll(() => decisionModel.stop());

const roots: string[] = [];

function project(schema: string) {
  const root = scratchProject("closing-repository-");
  roots.push(root);
  write(root, "openspec/config.yaml", `schema: ${schema}\n`);
  const module = new URL("../../../plant.ts", import.meta.url).href;

  const install = capture(process.execPath, ["--input-type=module", "-e", `
    const { schema, schemaYaml } = await import(process.argv[1]);
    schemaYaml.emitSchema(await schema.loadSchema(process.argv[2]), process.argv[3]);
  `, module, schema, join(root, "openspec/schemas", schema)], {
    cwd: root,
    env: { ...process.env, VITEST: "" },
  });

  expect(install.status, install.stderr).toBe(0);

  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("standardization repository", () => {
  it("asks for the verdict of a change and drops the records of its checkpoints", async () => {
    const dropped: string[] = [];

    const orders = new StandardizationRepositoryImplementation(new OpenSpecAdapter("/plant"), {
      verdictOf: async (change) => ({ verdict: "not verified", lacking: [`walk of ${change}`] }),
      dropRecords: async (change) => { dropped.push(change); },
    });

    expect(await orders.verdictOf("add-orders")).toEqual({ verdict: "not verified", lacking: ["walk of add-orders"] });
    await orders.dropRecords("add-orders");
    expect(dropped).toEqual(["add-orders"]);
  });

  it("archives a work order and preserves the access procedure's probe and credential names", async () => {
    const root = project("clean-backend");
    const name = "add-invoices";

    change(root, name, {
      parts: {
        phases: [true],
        procedures: [
          block(
            "Procedure",
            "invoices-access",
            [
              "@adds", "@purpose:access", "@topic:invoices", "@env:sandbox",
              "@probed:2026-11-16", "@keys:INVOICES_API_KEY,INVOICES_ACCOUNT",
            ],
            "**Requires** The two keys in .env.\n\n**Verification** It answers.",
          ),
        ],
      },
    });


    writeEvidence(root, {
      change: name,
      verdict: "verified",
      digest: await digestOf(root, name),
      scenarios: [],
      failing: [],
      review: { state: "skipped", warnings: [] },
      procedures: [],
    });

    const zone = new Date().getUTCHours() < 12 ? "Etc/GMT+12" : "Pacific/Kiritimati";
    const { output } = self(root, ["work-order", "standardize", name], { ...process.env, "TZ": zone });
    const archive = /^archived: add-invoices as (\d{4}-\d{2}-\d{2}-add-invoices)$/m.exec(output)?.[1];
    expect(archive, output).toBeDefined();
    expect(existsSync(join(root, "openspec/changes/archive", archive!, "plan.md"))).toBe(true);
    expect(existsSync(join(root, "openspec/specs/orders/get-order/spec.md"))).toBe(true);
    const runbook = readFileSync(join(root, "openspec/runbooks/access/invoices.md"), "utf8");

    expect(runbook).toContain(
      `<!-- @origin:${archive} @env:sandbox @probed:2026-11-16 @keys:INVOICES_API_KEY,INVOICES_ACCOUNT`,
    );

    expect(consolidated.readConsolidated(root).procedures.get("invoices-access")?.keys)
      .toEqual(["INVOICES_API_KEY", "INVOICES_ACCOUNT"]);
  }, 120_000);

  it("leaves only what stands in a project whose artifacts live in GitHub", async () => {
    const root = project("clean-backend");
    const github = fakeGithub();
    roots.push(github.home);
    const name = "add-invoices";
    write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], artifacts: { place: "github" } };\n');

    change(root, name, {
      parts: { phases: [true], decisions: [block("Decision", "one-invoice", ["@adds", "@area:product", "@topic:invoices", "@applies:domain", "@enforced:none", "@by:person"])] },
    });

    write(root, `openspec/changes/${name}/spikes/invoices.html`, "<p></p>\n");
    commitAll(root);

    writeEvidence(root, {
      change: name, verdict: "verified", digest: await digestOf(root, name), scenarios: [], failing: [], review: { state: "skipped", warnings: [] }, procedures: [],
    });

    const { output } = self(root, ["work-order", "standardize", name], { ...process.env, PATH: github.path });
    const origin = /^archived: add-invoices as (\S+)$/m.exec(output)?.[1];
    expect(origin, output).toBeDefined();
    expect(output).toContain("Closes #46, closes #47, closes #48");

    const [plan, , spec] = github.issues();
    expect(plan!.labels.map((label) => label.name)).toEqual(["plan", "approved", "archived", "spec:orders"]);
    expect(plan!.body).toContain(`Archived as \`${origin}\`.`);
    expect(plan!.body).toMatch(/\[spikes\/invoices\.html\]\(https:\/\/example\.test\/acme\/shop\/blob\/[0-9a-f]{40}\//);

    expect(spec!.body)
      .toContain("(https://example.test/acme/shop/blob/main/openspec/specs/orders/get-order/spec.md)");

    const address = "https://example.test/acme/shop/issues/46";
    expect(existsSync(join(root, "openspec/changes/archive"))).toBe(false);
    expect(existsSync(join(root, "openspec/changes", name))).toBe(false);

    expect(readFileSync(join(root, "openspec/specs/orders/get-order/spec.md"), "utf8"))
      .toContain(`\n\nFrom the plan [${origin}](${address}). <!-- @origin:${origin} @by:agent -->\n\n`);

    expect(readFileSync(join(root, "openspec/adr/product/invoices.md"), "utf8")).toContain(`From the plan [${origin}](${address}).`);
  }, 120_000);

  it("writes the same decisions and procedures from tags in sight and from hidden ones, whatever way what stands holds its own", async () => {
    const [FIRST, SECOND] = ["2026-12-01-first", "2026-12-02-second"];
    const OPERATIONS = ["modifies", "replaces", "renames", "removes"];

    // each block that stands: with its tags in sight, linked, as before, and hidden
    const stands = {
      seen: (tags: string) => `[@origin:${FIRST}](https://example.test/issues/4) ${tags}`,
      hidden: (tags: string) => `From the plan [${SECOND}](https://example.test/issues/5). <!-- @origin:${SECOND} ${tags} -->`,
    };

    const forms = Object.keys(stands) as (keyof typeof stands)[];
    const hide = (text: string) => text.replace(/^(@.*)$/gm, "<!-- $1 -->");

    const archivedFrom = async (written: (text: string) => string) => {
      const root = project("clean-backend");
      const github = fakeGithub();
      roots.push(github.home);
      write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], artifacts: { place: "github" } };\n');

      const kinds = [
        { kind: "Decision", topic: "invoices", file: "openspec/adr/product/invoices.md", own: "@applies:domain @enforced:none @by:person", where: "@area:product" },
        { kind: "Procedure", topic: "invoices", file: "openspec/runbooks/access/invoices.md", own: "@env:sandbox @probed:2026-11-16 @keys:INVOICES_API_KEY @by:person", where: "@purpose:access" },
      ] as const;

      for (const { kind, file, own } of kinds)
        write(root, file, ["# invoices", ...forms.flatMap((form) => ["kept", ...OPERATIONS].map((name) => `### ${kind}: ${name}-${form} · It stands\n\n${stands[form](own)}\n\nThe text of before SHALL stand.`))].join("\n\n") + "\n");

      const planned = ({ kind, topic, own, where }: typeof kinds[number]) => [
        block(kind, "added", ["@adds", where, `@topic:${topic}`, ...own.split(" ")]),
        ...forms.flatMap((form) => OPERATIONS.map((operation) => block(
          kind, operation === "modifies" || operation === "removes" ? `${operation}-${form}` : `${operation}-${form}-now`,
          [`@${operation}:${operation}-${form}`, `@base:${form === "seen" ? FIRST : SECOND}`, where, `@topic:${topic}`, ...own.split(" ")],
        ))),
      ].map(written);

      change(root, "sync", { parts: { phases: [true], decisions: planned(kinds[0]), procedures: planned(kinds[1]) } });
      commitAll(root);
      writeEvidence(root, { change: "sync", verdict: "verified", digest: await digestOf(root, "sync"), scenarios: [], failing: [], review: { state: "skipped", warnings: [] }, procedures: [] });
      const { output } = self(root, ["work-order", "standardize", "sync"], { ...process.env, PATH: github.path });
      const origin = /^archived: sync as (\S+)$/m.exec(output)?.[1];
      expect(origin, output).toBeDefined();

      return { origin, texts: kinds.map(({ file }) => readFileSync(join(root, file), "utf8")), standing: consolidated.readConsolidated(root) };
    };

    const [inSight, hidden] = await Promise.all([archivedFrom((text) => text), archivedFrom(hide)]);
    expect(hidden.texts).toEqual(inSight.texts);

    for (const found of [hidden.standing.decisions, hidden.standing.procedures]) {
      const origins = Object.fromEntries([...found].map(([slug, { origin }]) => [slug, origin]));

      expect(origins).toEqual({
        added: hidden.origin, "kept-seen": FIRST, "kept-hidden": SECOND,
        ...Object.fromEntries(forms.flatMap((form) => [`modifies-${form}`, `replaces-${form}-now`, `renames-${form}-now`].map((slug) => [slug, hidden.origin]))),
      });
    }

    for (const { keys } of hidden.standing.procedures.values()) expect(keys).toEqual(["INVOICES_API_KEY"]);
  }, 120_000);

  it("uses the same command to archive a work order whose process has no workstreams", async () => {
    const root = project("spec-plan");
    const name = "record-outage";
    change(root, name, { schema: "spec-plan", deltas: {}, parts: { phases: [true] } });
    write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"] };\n');
    const verified = self(root, ["work-order", "inspect", name]);
    expect(verified.status, verified.output).toBe(0);
    expect(verified.output).toContain("verified: record-outage");
    expect(verified.output).toContain("- review: run, 0 warning(s)");

    const { output } = self(root, ["work-order", "standardize", name]);
    const archive = /^archived: record-outage as (\d{4}-\d{2}-\d{2}-record-outage)$/m.exec(output)?.[1];
    expect(archive, output).toBeDefined();
    expect(existsSync(join(root, "openspec/changes/archive", archive!, "plan.md"))).toBe(true);
  }, 120_000);
});
