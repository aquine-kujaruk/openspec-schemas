import { expect, it } from "vitest";
import { EquipmentInstallationService } from "../../../../../factory/maintenance/domain/services/equipment-installation.service.ts";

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

it("replaces one generated section and preserves project lines on both sides", () => {
  const before = "Own line\n<!-- apm:start -->\nOld rules\n<!-- apm:end -->\nAnother line\n";
  expect(service.withSection(before, ["New rules"])).toBe(
    "Own line\n<!-- apm:start -->\nNew rules\n<!-- apm:end -->\nAnother line\n",
  );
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
