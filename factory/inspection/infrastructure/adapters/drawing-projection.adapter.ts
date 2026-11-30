import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMMAND } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { DrawingProjectionAdapterInterface } from "../adapter-interfaces/drawing-projection.adapter-interface.ts";
import { CHANGES, type OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

const { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } = new FileSystemAdapter();

export class DrawingProjectionAdapter implements DrawingProjectionAdapterInterface {
  private readonly openSpec: Pick<OpenSpecAdapterInterface, "run">;

  constructor(openSpec: Pick<OpenSpecAdapterInterface, "run">) {
    this.openSpec = openSpec;
  }

  mergeDrawings(root: string, changes: string[]) {
    const copy = mkdtempSync(join(tmpdir(), `${COMMAND}-merged-`));
    const dispose = () => rmSync(copy, { recursive: true, force: true });

    try {
      mkdirSync(join(copy, CHANGES), { recursive: true });

      for (const part of ["openspec/specs", "openspec/config.yaml"])
        if (existsSync(join(root, part)))
          cpSync(join(root, part), join(copy, part), { recursive: true });

      if (existsSync(join(root, "openspec/schemas")))
        symlinkSync(
          realpathSync(join(root, "openspec/schemas")),
          join(copy, "openspec/schemas"),
        );

      for (const name of changes) {
        cpSync(join(root, CHANGES, name), join(copy, CHANGES, name), {
          recursive: true,
        });

        const merged = this.openSpec.run(copy, ["archive", name, "-y"]);

        if (merged.status !== 0)
          throw new QualityException(
            `the delta specs of ${name} do not merge:\n${merged.output}`,
            { cause: merged },
          );
      }

      return { root: copy, changes, dispose };
    } catch (error) {
      dispose();

      throw error;
    }
  }
}
