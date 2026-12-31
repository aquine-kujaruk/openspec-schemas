import { ArchitectureStandardsService } from "./inspection/domain/services/architecture-standards.service.ts";

export type { ArtifactDefinition } from "./shared/domain/schemas/line-types.schema.ts";
export type { BlockParams } from "./shared/domain/schemas/plan-document.schema.ts";
export type { Candidate } from "./planning/domain/schemas/work-order-assessment.schema.ts";
export { ChangeContentsValueObject } from "./shared/domain/value-objects/change-contents.value-object.ts";
export type { Check } from "./shared/domain/schemas/line-types.schema.ts";
export type { CheckpointDeclaration } from "./shared/domain/schemas/line-types.schema.ts";
export type { ClassDeclParams } from "./inspection/domain/schemas/source-shape.schema.ts";
export type { CoreDefinition } from "./shared/domain/schemas/line-types.schema.ts";
export type { FactoryConfig } from "./shared/domain/schemas/line-types.schema.ts";
export type { FamilyDeclaration } from "./shared/domain/schemas/line-types.schema.ts";
export type { FindingParams } from "./planning/domain/schemas/work-order-assessment.schema.ts";
export type { JudgementRequestParams, JudgedParams } from "./planning/domain/schemas/work-order-assessment.schema.ts";
export type { Findings } from "./inspection/infrastructure/adapter-interfaces/architecture-samples.adapter-interface.ts";
export type { Layer } from "./shared/domain/schemas/line-types.schema.ts";
export type { Options } from "./shared/domain/schemas/line-types.schema.ts";
export type { PackageManifest } from "./shared/domain/schemas/line-types.schema.ts";
export type { RecordDefinition } from "./shared/domain/schemas/line-types.schema.ts";
export type { SchemaDefinition } from "./shared/domain/schemas/line-types.schema.ts";
export type { SchemaVariant } from "./shared/domain/schemas/line-types.schema.ts";
export type { StandingParams } from "./shared/domain/schemas/standing-record.schema.ts";
export type { TagParams } from "./shared/domain/schemas/plan-document.schema.ts";
export type { Validator } from "./planning/domain/schemas/work-order-assessment.schema.ts";
export type { VerdictParams } from "./planning/domain/schemas/work-order-assessment.schema.ts";
export type { VetoedParams } from "./shared/domain/schemas/line-types.schema.ts";
export type { WorkstreamDeclaration } from "./shared/domain/schemas/line-types.schema.ts";
export { DEFAULTS } from "./shared/domain/schemas/review.schema.ts";
export { sdkArchitecture as architecture } from "./plant.ts";
export { coreRules } from "./inspection/infrastructure/adapters/lint.adapter.ts";
import { CatalogAdapter } from "./engineering/infrastructure/adapters/catalog.adapter.ts";
export const declareProducts = CatalogAdapter.declareProducts;
export { anchorOf } from "./shared/domain/schemas/plan-document.schema.ts";
export { deltaRequirementsOf } from "./shared/domain/schemas/plan-document.schema.ts";
export { deltaSpecGlob } from "./shared/infrastructure/adapters/process.adapter.ts";
export { sdkExampleArchitecture as exampleArchitecture } from "./plant.ts";
export { sdkExamples as examples } from "./plant.ts";
export { sdkExpectations as expectations } from "./plant.ts";
export { sdkLoadSchema as loadSchema } from "./plant.ts";
export { node } from "./shared/domain/schemas/platform.schema.ts";
export { operationsOf } from "./shared/domain/schemas/plan-document.schema.ts";
export { productSpecPath } from "./shared/infrastructure/adapters/process.adapter.ts";
export { RouteValueObject } from "./shared/domain/value-objects/route.value-object.ts";
export { restrictedGlobals } from "./inspection/infrastructure/adapters/lint.adapter.ts";
export { restrictedImports } from "./inspection/infrastructure/adapters/lint.adapter.ts";
export { sdkRuleIds as ruleIds } from "./plant.ts";
export { schemaPackageVeto } from "./inspection/infrastructure/adapters/lint.adapter.ts";
export { isRequirementTagLine } from "./shared/domain/schemas/plan-document.schema.ts";
export { tagOf } from "./shared/domain/schemas/plan-document.schema.ts";
export { withTagsShown } from "./shared/domain/schemas/plan-document.schema.ts";
export { sdkValidateChange as validateChange } from "./plant.ts";
export { web } from "./shared/domain/schemas/platform.schema.ts";
export { judgements } from "./plant.ts";
export type { Judgement } from "./inspection/infrastructure/adapters/rubric-evidence.adapter.ts";
export { assertRubricCase } from "./inspection/infrastructure/adapters/rubric-evidence.adapter.ts";

export const {
  classesOf,
  codeOnly,
  constructorBody,
  constructorParams,
  glued,
  has,
  importsOf,
  namesTheRoleRule,
  not,
  pascal,
  throws,
  throwsDomainExceptionsRule,
  vocabularyRules,
} = ArchitectureStandardsService;

export { askedOf, rubricRowsOf } from "./shared/domain/schemas/rubric-table.schema.ts";
export { rubricWarnings } from "./inspection/infrastructure/adapters/rubric-evidence.adapter.ts";
export { PlantAdapter } from "./engineering/infrastructure/adapters/plant.adapter.ts";

export { ModuleRootsValueObject as moduleRoots } from "./shared/domain/value-objects/module-roots.value-object.ts";
export { OUTSIDE_THE_KINDS } from "./shared/domain/schemas/module-roots.schema.ts";
