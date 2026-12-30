import { expect, it } from "vitest";
import { EquipmentInstallationService } from "../../../../domain/services/equipment-installation.service.ts";

const service = new EquipmentInstallationService();
const tarball = "file:.claude/skills/setup/assets/factory-0.14.0.tgz";

it.each([tarball, `${tarball}(@types/node@26.6.5)`])(
  "reads the pinned version when pnpm resolves %s",
  (version) => {
    expect(service.pinnedVersion("factory", { devDependencies: { factory: tarball } }, {
      importers: { ".": { devDependencies: { factory: { version } } } },
      packages: { [`factory@${tarball}`]: { version: "0.14.0" } },
    })).toBe("0.14.0");
  },
);

const SECTION = "<!-- apm:start -->\nOld rules\n<!-- apm:end -->\n";

it.each([
  ["on both sides", `Own line\n${SECTION}Another line\n`, "Own line\n\nAnother line\n"],
  ["before it", `# Rules\n\n  Own line\n\n${SECTION}`, "# Rules\n\n  Own line\n"],
  ["after it", `${SECTION}\nOwn line\n`, "Own line\n"],
  ["around two of them", `${SECTION}\nOwn line\n\n${SECTION}`, "Own line\n"],
  ["and no section", "Own line\n\n\nAnother line", "Own line\n\n\nAnother line"],
])("takes the generated section away and keeps the project's lines %s", (_where, before, after) => {
  expect(service.withoutSection(before)).toBe(after);
});

it("leaves no file when the generated section was all it held", () => {
  expect(service.withoutSection(SECTION)).toBeUndefined();
  expect(service.withoutSection(`\n${SECTION}\n`)).toBeUndefined();
});

const SCRATCH = [".playwright-cli/", ".impeccable/"];
const BLOCK = "# factory:start\n.playwright-cli/\n.impeccable/\n# factory:end\n";

it("appends the scratch section to an empty ignore file", () => {
  expect(service.withIgnoreSection(undefined, SCRATCH)).toBe(BLOCK);
  expect(service.withIgnoreSection("", SCRATCH)).toBe(BLOCK);
});

it("appends the scratch section after the project's own lines", () => {
  expect(service.withIgnoreSection("node_modules/\ndist/\n", SCRATCH)).toBe(`node_modules/\ndist/\n\n${BLOCK}`);
});

it("replaces an outdated scratch section and keeps the lines around it", () => {
  const before = "node_modules/\n# factory:start\n.playwright-cli/\n# factory:end\ndist/\n";
  expect(service.withIgnoreSection(before, SCRATCH)).toBe(`node_modules/\n${BLOCK}dist/\n`);
});

it("keeps a current scratch section once", () => {
  const before = `node_modules/\n\n${BLOCK}`;
  const after = service.withIgnoreSection(before, SCRATCH);
  expect(after).toBe(before);
  expect(after.split("# factory:start")).toHaveLength(2);
});

it("reads the entries of the scratch section, or none when the file lacks it", () => {
  expect(service.ignoreSectionOf(`dist/\n${BLOCK}`)).toEqual(SCRATCH);
  expect(service.ignoreSectionOf("dist/\n")).toBeUndefined();
  expect(service.ignoreSectionOf(undefined)).toBeUndefined();
});

it("finds the section after an end marker the project wrote before it, and keeps it once", () => {
  const before = `# factory:end (old)\nnode_modules/\n\n${BLOCK}`;

  expect(service.ignoreSectionOf(before)).toEqual(SCRATCH);
  expect(service.withIgnoreSection(before, SCRATCH)).toBe(before);
  expect(service.withIgnoreSection(service.withIgnoreSection("# factory:end (old)\n", SCRATCH), SCRATCH).split("# factory:start")).toHaveLength(2);
});
