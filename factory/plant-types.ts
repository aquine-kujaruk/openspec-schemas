type PlantModule = typeof import("./plant.ts");

export type PlantEngineering = Pick<PlantModule, "loadValidationProcess" | "graph" | "products" | "project" | "schema" | "schemaYaml">;
export type PlantProducts = PlantEngineering["products"];
export type PlantProject = PlantEngineering["project"];
export type PlantDoctor = PlantModule["doctor"];
export type PlantBuildingWorkOrders = PlantModule["buildingWorkOrders"];
export type PlantListProducts = PlantModule["listProducts"];
export type PlantInstalled = PlantModule["installed"];
export type PlantKnownOrder = PlantModule["knownOrder"];
export type PlantFindings = PlantModule["findings"];

export type PlantInspection = Pick<PlantModule,
  "certificateFiles" | "digestOf" | "exampleFile" | "examples" | "gaugeLayout" | "inImplementation" |
  "projectDrawings" | "readEvidence" | "rules" | "test"
>;

export type PlantRecordFeedback = PlantModule["recordFeedback"];
