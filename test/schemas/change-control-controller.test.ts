import { describe, expect, it } from "vitest";
import { AuthorizeWriteUseCase } from "../../factory/change-control/application/use-cases/authorize-write.use-case.ts";
import { ChangeControlController } from "../../factory/change-control/framework/controllers/change-control.controller.ts";
import { BaseController, type CliRequest } from "../../factory/shared/framework/router/index.ts";

const plant = {
  readPlant: async () => ({
    lines: [{ name: "", folder: ".", roots: ["src"], acceptance: "test/acceptance" }],
    root: "/project",
    protectedAreas: [],
    restrictedAreas: [],
  }),
  readCommitPlaces: async () => ({ scratch: [], standard: [], committable: [] }),
  changeDeclaration: () => undefined,
  projectPath: (file: string) => file,
};

BaseController.register({
  products: {
    projectProducts: async () => [{ name: "", root: ".", config: { acceptance: "test/acceptance" } }],
    legacyProducts: async (root: string) => root === "/migration" ? [{ name: "api-legacy", root: "apps/api-legacy" }] : [],
    readProjectConfig: async () => undefined,
    productRoots: () => ["src"],
  },
  buildingWorkOrders: async () => [],
});

const request = (path: string): CliRequest => ({ command: "write authorize", args: [path], input: {}, workingDirectory: "/project" });

describe("the change-control controller", () => {
  it.each([
    ["src/orders/order.entity.ts", "refused"],
    ["README.md", undefined],
  ])("keeps the use case's decision on %s in its result", async (path, failure) => {
    const direct = await new AuthorizeWriteUseCase(plant).execute([path]);
    const result = await ChangeControlController.authorizeWrite(request(path));

    expect(result.failure?.kind).toBe(failure);
    expect(result.warnings ?? []).toEqual(direct.refusals.map(({ reason }) => reason));
  });
});

it("adds legacy folders to the write guard", async () => {
  const result = await ChangeControlController.authorizeWrite({ ...request("apps/api-legacy/config.json"), workingDirectory: "/migration" });

  expect(result.failure?.kind).toBe("refused");
  expect(result.warnings?.[0]).toContain("api-legacy is legacy");
});
