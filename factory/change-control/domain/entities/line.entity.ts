import { matchesGlob } from "node:path";
import type { ModuleRootsParams } from "../../../shared/domain/schemas/module-roots.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { LineSchema, type LineParams } from "../schemas/line.schema.ts";

export class LineEntity {
  readonly folder!: string;
  readonly name!: string;
  readonly roots!: string[];
  readonly acceptance!: string;
  readonly legacy!: boolean;
  readonly tests?: ModuleRootsParams;
  readonly ignore?: string[];

  constructor(props: LineParams) {
    validateSchema(this, LineSchema, props);
  }

  occupies(path: string): boolean {
    return this.folder === "." || this.within(path, this.folder);
  }

  makes(path: string): boolean {
    return this.matches(path, this.roots);
  }

  /** Whether `path` is a test, or supports one, outside the kinds of this line and of what it ignores, or configures a test runner it does not use. */
  strays(path: string): boolean {
    if (this.tests && ModuleRootsValueObject.configuresOtherRunner(path)) return true;

    return this.isOfNoKind(path) && !this.leavesOut(path);
  }

  /** Whether `path` is a test of no kind of this line in a path it ignores: not the product's, so it only needs a change. */
  leavesOut(path: string): boolean {
    return this.isOfNoKind(path) && this.matches(path, this.ignore ?? []);
  }

  /** Whether `path` is a test, or supports one, outside the kinds of this line; the configuration of a runner is neither. */
  private isOfNoKind(path: string): boolean {
    if (!this.tests || ModuleRootsValueObject.configuresOtherRunner(path) || ModuleRootsValueObject.configuresOwnRunner(path)) return false;

    return ModuleRootsValueObject.namesTest(path) && !ModuleRootsValueObject.of(this.tests).kindOf(path);
  }

  private matches(path: string, patterns: string[]): boolean {
    return patterns.some((pattern) => this.within(path, pattern) || matchesGlob(path, pattern));
  }

  private within(path: string, folder: string): boolean {
    return path === folder || path.startsWith(`${folder}/`);
  }
}
