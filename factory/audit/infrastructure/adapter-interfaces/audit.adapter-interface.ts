import { z } from "zod";

import type {
  AuditAnswers,
  AuditFileParams,
  AuditPassParams,
  AuditQuestionParams,
  AuditRubricParams,
  AuditSourceParams,
  AuditSpan,
} from "../../domain/schemas/audit-material.schema.ts";

export const AuditPassResponseSchema = z.object({
  rubric: z.string().optional(),
  files: z.record(z.string(), z.object({ hash: z.string(), commit: z.string().nullable() })),
});

const PackageDependenciesSchema = z.record(z.string(), z.string());

export const PackageManifestResponseSchema = z.object({
  dependencies: PackageDependenciesSchema.optional(),
  devDependencies: PackageDependenciesSchema.optional(),
});

export interface AuditAdapterInterface {
  listRubrics(root: string, paths: string[]): AuditRubricParams[];
  listPackageNames(root: string): string[];
  listCoreFiles(root: string, modules: string, folders: string[]): AuditFileParams[];
  readPass(root: string): AuditPassParams;
  savePass(root: string, pass: AuditPassParams): void;
  findCommit(root: string): string | null;
  hashContent(content: string): string;
  askQuestions(state: string, questions: AuditQuestionParams[]): Promise<AuditAnswers>;
  outlineSource(source: AuditSourceParams): AuditSpan[];
}
