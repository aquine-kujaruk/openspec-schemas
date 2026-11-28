import { BaseController } from "../../../shared/framework/router/index.ts";
import { AuditUseCase, type AuditInput } from "../../application/use-cases/audit.use-case.ts";
import type { AuditRepositoryInterface } from "../../application/repository-interfaces/audit.repository-interface.ts";
import type { Io } from "../../../shared/domain/schemas/io.schema.ts";

type AuditResources = {
  initialize(): Promise<void>;
  records(): { repository: AuditRepositoryInterface; input: AuditInput };
};

let wiring: {
  resources: AuditResources;
  io: Io;
};

export function configureAuditController(resources: AuditResources, io: Io): typeof AuditController {


  wiring = { resources, io };

  return AuditController;
}

export class AuditController extends BaseController {
  static async review(): Promise<number> {
    await wiring.resources.initialize();
    const { repository, input } = wiring.resources.records();
    const report = await new AuditUseCase(repository).execute(input);

    if ("lines" in report) for (const line of report.lines) wiring.io.write(line);
    else wiring.io.warn(report.issue);

    return report.code;
  }
}
