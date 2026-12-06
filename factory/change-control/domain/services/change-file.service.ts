import type { ChangeContentsParams } from "../../../shared/domain/schemas/change-contents.schema.ts";
import { ChangeContentsValueObject } from "../../../shared/domain/value-objects/change-contents.value-object.ts";
import type { RefusalParams } from "../schemas/authorization.schema.ts";

const CHANGE_FILE = /^openspec\/changes\/(?!archive\/)([^/]+)\/(.+)$/;

/** Judges a file under an open change's folder, which only that change's schema can place. */
export class ChangeFileService {
  fileOf(path: string): { change: string; file: string } | undefined {
    const found = CHANGE_FILE.exec(path);

    return found ? { change: found[1]!, file: found[2]! } : undefined;
  }

  /** The refusal of a file under an open change's folder that the change's schema does not declare; one under a change that does not exist is refused as having no place only when `unplacedWithoutChange`. */
  refusalOf(path: string, declarationOf: (change: string) => ChangeContentsParams | undefined, unplacedWithoutChange: boolean): RefusalParams | undefined {
    const found = this.fileOf(path);
    if (!found) return undefined;
    const declaration = declarationOf(found.change);
    if (!declaration) return unplacedWithoutChange ? this.unplaced(path) : undefined;

    return this.undeclared(path, found.file, declaration);
  }

  private undeclared(path: string, file: string, declaration: ChangeContentsParams): RefusalParams | undefined {
    if (new ChangeContentsValueObject(declaration).declares(file)) return undefined;

    return {
      path,
      reason: `${path} is undeclared. The change's schema declares ${[...declaration.artifacts, ...declaration.records].join(", ")}. Ask the person where the new file belongs.`,
    };
  }

  unplaced(path: string): RefusalParams {
    return {
      path,
      reason: `\`${path}\` has no place in this project: it is outside the products, \`openspec/\` and the committable areas of \`factory.config.ts\`. Leave it out of the commit, or ask the person to declare its place in \`committableAreas\` or to commit it by hand. Never bypass this guard.`,
    };
  }
}
