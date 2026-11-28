type EngineeringModule = typeof import("./engineering/framework/engineering.composition.ts");

export type PlantEngineering = Pick<EngineeringModule, "graph" | "products" | "project" | "schema" | "schemaYaml">;
export type PlantProducts = PlantEngineering["products"];
export type PlantProject = PlantEngineering["project"];
export type PlantDoctor = ReturnType<typeof import("./maintenance/framework/maintenance.composition.ts").composeMaintenance>["doctor"];
export type PlantBuildingWorkOrders = typeof import("./floor/framework/controllers/floor.controller.ts").FloorController.buildingWorkOrders;
export type PlantAuditCases = typeof import("./inspection/infrastructure/adapters/rubric-evidence.adapter.ts").RubricEvidenceAdapter.cases;
export type PlantReadExamples = import("./inspection/infrastructure/adapter-interfaces/architecture-samples.adapter-interface.ts").ArchitectureSamplesAdapterInterface["parseExampleFile"];
