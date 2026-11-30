import { BaseController } from "../../../shared/framework/router/index.ts";
import { AuditUseCase, type AuditInput } from "../../application/use-cases/audit.use-case.ts";
import type { AuditRepositoryInterface } from "../../application/repository-interfaces/audit.repository-interface.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

type AuditResources = {
  initialize(): Promise<void>;
  records(): { repository: AuditRepositoryInterface; input: AuditInput };
};

let wiring: {
  resources: AuditResources;
  terminal: Terminal;
};

export function configureAuditController(resources: AuditResources, terminal: Terminal): typeof AuditController {


  wiring = { resources, terminal: terminal };

  return AuditController;
}

export class AuditController extends BaseController {
  static async review(args: string[] = []): Promise<number> {
    await wiring.resources.initialize();
    const { repository, input } = wiring.resources.records();
    const report = await new AuditUseCase(repository).execute({ ...input, full: args.includes("--full") });

    if ("lines" in report) for (const line of report.lines) wiring.terminal.write(line);
    else wiring.terminal.warn(report.issue);

    return report.code;
  }
}
