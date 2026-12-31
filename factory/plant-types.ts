type PlantModule = typeof import("./plant.ts");
type PlantMaintenance = typeof import("./plant-maintenance.ts");

export type PlantEngineering = Pick<PlantModule, "loadValidationProcess" | "topologyOf" | "graph" | "products" | "project" | "schema" | "schemaYaml">;
export type PlantProducts = PlantEngineering["products"];
export type PlantProject = PlantEngineering["project"];
export type PlantDoctor = PlantMaintenance["doctor"];
export type PlantBuildingWorkOrders = PlantModule["buildingWorkOrders"];
export type PlantStageStarts = PlantModule["stageStarts"];
export type PlantRouteOf = PlantModule["routeOf"];
export type PlantMarkClosed = PlantModule["markClosed"];
export type PlantRefusedCommit = PlantModule["refusedCommit"];
export type PlantIsKeptCheck = PlantModule["isKeptCheck"];
export type PlantBuiltProject = PlantModule["builtProject"];
export type PlantListProducts = PlantModule["listProducts"];
export type PlantInstalled = PlantMaintenance["installed"];
export type PlantKnownOrder = PlantModule["knownOrder"];
export type PlantFindings = PlantModule["findings"];

export type PlantInspection = Pick<PlantModule,
  "exampleFile" | "examples" | "gaugeLayout" | "inImplementation" | "projectDrawings" | "rules" | "test"
>;

export type PlantDropRecords = PlantModule["dropRecords"];
export type PlantChangedPaths = PlantModule["changedPaths"];
export type PlantCheckpointFaults = PlantModule["checkpointFaults"];

export type PlantRecordFeedback = PlantModule["recordFeedback"];
