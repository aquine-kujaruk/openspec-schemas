import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { consolidated } from "../../../factory/plant.ts";
import { QualityCertificateFileAdapter } from "../../../factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { block, change, commitAll, fakeGithub, scratchProject, write } from "../../schemas/support/factory-fixtures.ts";

const { capture, self } = new ProcessAdapter();

const roots: string[] = [];
function project(schema: string) {
  const root = scratchProject("closing-repository-");
  roots.push(root);
  write(root, "openspec/config.yaml", `schema: ${schema}\n`);
  const module = new URL("../../../factory/plant.ts", import.meta.url).href;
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
    const files = new QualityCertificateFileAdapter(root, "openspec/changes", async () => []);
    files.writeEvidence({
      change: name,
      verdict: "verified",
      digest: await files.digestOf(name),
      scenarios: [],
      failing: [],
      review: { state: "skipped", warnings: [] },
      procedures: [],
    });

    const TZ = new Date().getUTCHours() < 12 ? "Etc/GMT+12" : "Pacific/Kiritimati";
    const { output } = self(root, ["work-order", "standardize", name], { ...process.env, TZ });
    const archive = /^archived: add-invoices as (\d{4}-\d{2}-\d{2}-add-invoices)$/m.exec(output)?.[1];
    expect(archive, output).toBeDefined();
    expect(existsSync(join(root, "openspec/changes/archive", archive!, "plan.md"))).toBe(true);
    expect(existsSync(join(root, "openspec/specs/orders/get-order/spec.md"))).toBe(true);
    const runbook = readFileSync(join(root, "openspec/runbooks/access/invoices.md"), "utf8");
    expect(runbook).toContain(
      `@origin:${archive} @env:sandbox @probed:2026-11-16 @keys:INVOICES_API_KEY,INVOICES_ACCOUNT`,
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
    const files = new QualityCertificateFileAdapter(root, "openspec/changes", async () => []);
    files.writeEvidence({
      change: name, verdict: "verified", digest: await files.digestOf(name), scenarios: [], failing: [], review: { state: "skipped", warnings: [] }, procedures: [],
    });

    const { output } = self(root, ["work-order", "standardize", name], { ...process.env, PATH: github.path });
    const origin = /^archived: add-invoices as (\S+)$/m.exec(output)?.[1];
    expect(origin, output).toBeDefined();
    expect(output).toContain("Closes #46, closes #47");

    const [plan, phase] = github.issues();
    expect(plan!.labels.map((label) => label.name)).toEqual(["plan", "approved", "archived", "spec:orders"]);
    expect(plan!.body).toContain(`Archived as \`${origin}\`.`);
    expect(plan!.body).toMatch(/\[spikes\/invoices\.html\]\(https:\/\/example\.test\/acme\/shop\/blob\/[0-9a-f]{40}\//);
    expect(`${plan!.body}${phase!.body}`)
      .toContain("(https://example.test/acme/shop/blob/main/openspec/specs/orders/get-order/spec.md)");

    const address = "https://example.test/acme/shop/issues/46";
    expect(existsSync(join(root, "openspec/changes/archive"))).toBe(false);
    expect(existsSync(join(root, "openspec/changes", name))).toBe(false);
    expect(readFileSync(join(root, "openspec/specs/orders/get-order/spec.md"), "utf8"))
      .toContain(`\n\n\`@by:agent\` [\`@origin:${origin}\`](${address})\n\n`);
    expect(readFileSync(join(root, "openspec/adr/product/invoices.md"), "utf8")).toContain(`[@origin:${origin}](${address})`);
  }, 120_000);

  it("uses the same command to archive a work order whose process has no workstreams", async () => {
    const root = project("spec-plan");
    const name = "record-outage";
    change(root, name, { schema: "spec-plan", deltas: {}, parts: { phases: [true] } });
    write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], review: { keyVariable: "FACTORY_TEST_UNUSED_AUDIT_KEY" } };\n');
    const verified = self(root, ["work-order", "inspect", name]);
    expect(verified.status, verified.output).toBe(0);
    expect(verified.output).toContain("verified: record-outage");
    expect(verified.output).toContain("- review: skipped");

    const { output } = self(root, ["work-order", "standardize", name]);
    const archive = /^archived: record-outage as (\d{4}-\d{2}-\d{2}-record-outage)$/m.exec(output)?.[1];
    expect(archive, output).toBeDefined();
    expect(existsSync(join(root, "openspec/changes/archive", archive!, "plan.md"))).toBe(true);
  }, 120_000);
});
