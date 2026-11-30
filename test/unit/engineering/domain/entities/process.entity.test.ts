import { describe, expect, it } from "vitest";

import { ProcessEntity } from "../../../../../factory/engineering/domain/entities/process.entity.ts";
import { WorkCenterValueObject } from "../../../../../factory/engineering/domain/value-objects/work-center.value-object.ts";
import { EngineeringException } from "../../../../../factory/engineering/domain/exceptions/engineering.exceptions.ts";


const center = (name: string, ...dependsOn: string[]) =>
  new WorkCenterValueObject({
    id: name,
    parts: [],
    waitsFor: dependsOn,
  });

const processOf = (...workCenters: WorkCenterValueObject[]) =>
  new ProcessEntity({ id: "clean-cli", name: "clean-cli", workCenters });

describe("process work centers", () => {
  it("runs dependencies first and allows independent work together", () => {
    const design = center("design");
    const build = center("build", "design");
    const proof = center("proof", "build");
    const inventory = center("inventory", "design");
    const process = processOf(proof, inventory, build, design);

    expect(process.executionOrder()).toEqual([design, build, proof, inventory]);
    expect(process.prerequisites(proof.id)).toEqual([design, build]);
    expect(process.mayRunTogether(inventory.id, proof.id)).toBe(true);
    expect(process.mayRunTogether(design.id, proof.id)).toBe(false);
  });

  it("rejects a cycle or an unknown work center", () => {
    expect(() => processOf(center("design", "build"), center("build", "design")).executionOrder())
      .toThrow(EngineeringException);
    expect(() => processOf(center("proof", "build")).executionOrder())
      .toThrow("Unknown work center build");
  });

  it("names the cycle it finds", () => {
    expect(processOf(center("design", "build"), center("build", "design")).cycle()).toEqual(["design", "build", "design"]);
    expect(processOf(center("design"), center("build", "design")).cycle()).toBeUndefined();
  });
});

describe("the workstreams of a schema, through the process", () => {
  const workstream = (id: string, ...dependsOn: string[]) => ({ id, layers: [{ name: id }], checks: [], dependsOn });
  const line = [workstream("modules", "adapters"), workstream("adapters", "app-domain"), workstream("app-domain"), workstream("react")];

  it("orders workstreams and finds prerequisites, parallel work, and layer owners", () => {
    const process = ProcessEntity.ofWorkstreams(line);

    expect(process.runOrder()).toEqual(["app-domain", "adapters", "modules", "react"]);
    expect(process.upstreamOf("modules")).toEqual(["app-domain", "adapters"]);
    expect(process.mayRunTogether("react", "modules")).toBe(true);
    expect(process.ownerOf("adapters")).toBe(line[1]);
    expect(process.ownerOf("unknown")).toBeUndefined();
    expect(process.withUpstream("adapters").map(({ id }) => id)).toEqual(["adapters", "app-domain"]);
  });

  it("rejects a topology whose dependencies form a cycle, naming it", () => {
    const topology = { a: { dependsOn: ["b"] }, b: { dependsOn: ["a"] } };
    const folders = { a: { layerFiles: [] }, b: { layerFiles: [] } };
    const declarations = { a: { layers: () => [] }, b: { layers: () => [] } };
    expect(() => ProcessEntity.loadWorkstreams(declarations, folders, topology, {} as never)).toThrow("workstream cycle: a → b → a");
  });
});
