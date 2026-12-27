import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { ArchiveRepositoryImplementation } from "../../infrastructure/repository-implementations/archive.repository-implementation.ts";
import { commitAll, fakeGithub, scratchProject, write } from "../../../../test/schemas/support/factory-fixtures.ts";

const { self } = new ProcessAdapter();
const ARCHIVE = "openspec/changes/archive";
const SPEC = "openspec/specs/orders/list-orders/spec.md";
const MONEY = "2026-11-20-add-money";
const ORDERS = "2026-12-01-add-orders";

const roots: string[] = [];

const project = (): string => {
  const root = scratchProject("archive-repository-");
  roots.push(root);

  return root;
};

const archived = (root: string, origin: string, deltas: Record<string, string> = {}) => {
  write(root, `${ARCHIVE}/${origin}/plan.md`, `# ${origin}\n\n## Phases\n\n### Phase 1: It works\n\n- [x] verify\n`);
  write(root, `${ARCHIVE}/${origin}/.openspec.yaml`, "schema: clean-backend\n");
  for (const [path, text] of Object.entries(deltas)) write(root, `${ARCHIVE}/${origin}/specs/${path}/spec.md`, text);
};

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("archive repository", () => {
  it("lists the archive oldest first, publishes a change by its name and removes it", async () => {
    const root = project();
    const published: string[][] = [];

    const repository = new ArchiveRepositoryImplementation(new OpenSpecAdapter(root), {
      publish: async (...names) => {
        published.push(names);

        return { url: "https://example.test/issues/46" };
      },
    });

    expect(await repository.listOrigins()).toEqual([]);
    archived(root, ORDERS);
    archived(root, MONEY);
    expect(await repository.listOrigins()).toEqual([MONEY, ORDERS]);

    expect(await repository.publishArchived(MONEY)).toEqual({ url: "https://example.test/issues/46" });
    expect(published).toEqual([["add-money", MONEY]]);

    await repository.removeArchived(MONEY);
    expect(await repository.listOrigins()).toEqual([ORDERS]);
    await repository.removeArchived(ORDERS);
    expect(existsSync(join(root, ARCHIVE))).toBe(false);
  });

  it("moves the archive of a GitHub project with one command, and only says so in a folder project", () => {
    const root = project();
    const github = fakeGithub();
    roots.push(github.home);
    const requirement = "### Requirement: Orders are listed\n\n`@by:agent`\n\nThe system SHALL list them.\n";
    archived(root, MONEY);
    archived(root, ORDERS, { "orders/list-orders": `## ADDED Requirements\n\n${requirement}` });
    write(root, `${ARCHIVE}/${ORDERS}/evidence.md`, "Seen.\n");
    write(root, SPEC, `# orders\n\n## Requirements\n\n${requirement}`);
    write(root, "openspec/adr/product/money.md", `# money\n\n### Decision: money-in-cents · Money\n\n@origin:${MONEY} @by:person\n\nIt SHALL stand.\n`);
    commitAll(root);
    const run = () => self(root, ["artifact", "move"], { ...process.env, PATH: github.path });

    expect(run().output).toContain("nothing moves");
    expect(github.issues()).toEqual([]);

    write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], artifacts: { place: "github" } };\n');
    const { status, output } = run();
    expect(status, output).toBe(0);
    expect(output).toContain(`moved: ${MONEY}\nmoved: ${ORDERS}`);

    expect(github.issues().map(({ number, state, state_reason: reason }) => [number, state, reason]))
      .toEqual([46, 47, 48, 49, 50].map((number) => [number, "closed", "completed"]));

    expect(github.issues()[2]!.labels.map(({ name }) => name)).toEqual(["plan", "archived", "spec:orders"]);
    expect(github.issues()[2]!.body).toMatch(/\[evidence\.md\]\(https:\/\/example\.test\/acme\/shop\/blob\/[0-9a-f]{40}\//);
    expect(existsSync(join(root, ARCHIVE))).toBe(false);
    expect(readFileSync(join(root, SPEC), "utf8")).toContain(`From the plan [${ORDERS}](https://example.test/acme/shop/issues/48). <!-- @origin:${ORDERS} @by:agent -->`);

    expect(readFileSync(join(root, "openspec/adr/product/money.md"), "utf8"))
      .toContain(`From the plan [${MONEY}](https://example.test/acme/shop/issues/46). <!-- @origin:${MONEY} @by:person -->`);

    expect(run().output).toContain("no archived change in the folder");
  }, 120_000);
});
