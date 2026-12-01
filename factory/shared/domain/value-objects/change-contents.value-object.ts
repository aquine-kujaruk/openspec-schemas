import { matchesGlob } from "node:path";
import { ChangeContentsSchema, type ChangeContentsParams } from "../schemas/change-contents.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

export class ChangeContentsValueObject {
  private readonly patterns: string[];

  constructor(props: ChangeContentsParams) {
    const { artifacts, records } = validateSchema(this, ChangeContentsSchema, props);
    this.patterns = [...artifacts, ...records];
  }

  declares(path: string): boolean {
    return !path.split("/").some((part) => !part || part === "." || part === "..") &&
      this.patterns.some((pattern) => matchesGlob(path, pattern));
  }
}
