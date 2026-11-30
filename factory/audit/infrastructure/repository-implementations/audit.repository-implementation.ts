import type { AuditRepositoryInterface } from "../../application/repository-interfaces/audit.repository-interface.ts";
import { AuditException } from "../../domain/exceptions/audit.exceptions.ts";
import type { AuditPassParams, AuditQuestionParams, AuditSourceParams, CoreLayoutParams } from "../../domain/schemas/audit-material.schema.ts";
import type { AuditAdapterInterface } from "../adapter-interfaces/audit.adapter-interface.ts";

export class AuditRepositoryImplementation implements AuditRepositoryInterface {
  private readonly resources: AuditAdapterInterface;

  constructor(resources: AuditAdapterInterface) {
    this.resources = resources;
  }

  coreLayout(root: string): CoreLayoutParams {
    const { domainFolder, coreFolders, roles } = this.read(() => this.resources.coreLayout(root));

    return { domainFolder, coreFolders, roles };
  }

  listRubrics(root: string, paths: string[]) {
    return this.read(() => this.resources.listRubrics(root, paths));
  }

  listPackageNames(root: string) {
    return this.read(() => this.resources.listPackageNames(root));
  }

  listCoreFiles(root: string, modules: string, folders: string[]) {
    return this.read(() => this.resources.listCoreFiles(root, modules, folders));
  }

  readPass(root: string) {
    return this.read(() => this.resources.readPass(root));
  }

  savePass(root: string, pass: AuditPassParams): void {
    this.read(() => this.resources.savePass(root, pass));
  }

  findCommit(root: string) {
    return this.read(() => this.resources.findCommit(root));
  }

  hashContent(content: string) {
    return this.resources.hashContent(content);
  }

  async askQuestions(state: string, questions: AuditQuestionParams[]) {
    try {
      return await this.resources.askQuestions(state, questions);
    } catch (cause) {
      throw this.failure(cause);
    }
  }

  outlineSource(source: AuditSourceParams) {
    return this.read(() => this.resources.outlineSource(source));
  }

  private read<Result>(request: () => Result): Result {
    try {
      return request();
    } catch (cause) {
      throw this.failure(cause);
    }
  }

  private failure(cause: unknown): AuditException {
    return cause instanceof AuditException
      ? cause
      : new AuditException(cause instanceof Error ? cause.message : String(cause), { cause });
  }
}
