import type {
  AuditAnswers,
  AuditFileParams,
  AuditPassParams,
  AuditQuestionParams,
  AuditRubricParams,
  AuditSourceParams,
  AuditSpan,
  CoreLayoutParams,
} from "../../domain/schemas/audit-material.schema.ts";

export interface AuditRepositoryInterface {
  coreLayout(root: string): CoreLayoutParams;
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
