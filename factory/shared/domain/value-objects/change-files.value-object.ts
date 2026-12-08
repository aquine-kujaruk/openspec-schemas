import { ChangeFilesSchema, type ChangeFilesParams, type PublishedStateParams } from "../schemas/change-files.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

/** The files of an open change, compared by fingerprint with what was last published or fetched. */
export class ChangeFilesValueObject {
  readonly change!: string;
  readonly files!: ChangeFilesParams["files"];

  constructor(props: ChangeFilesParams) {
    validateSchema(this, ChangeFilesSchema, props);
  }

  /** FNV-1a over the text: enough to tell whether it changed, with nothing outside the language. */
  static fingerprintOf(text: string): string {
    let hash = 0xcbf29ce484222325n;

    for (let index = 0; index < text.length; index++)
      hash = BigInt.asUintN(64, (hash ^ BigInt(text.charCodeAt(index))) * 0x100000001b3n);

    return `${text.length}-${hash.toString(16)}`;
  }

  /** One fingerprint for every file of a change, whatever the order they were read in. */
  static fingerprintOfFiles(files: ChangeFilesParams["files"]): string {
    const ordered = [...files].sort((left, right) => left.path.localeCompare(right.path));

    return ChangeFilesValueObject.fingerprintOf(JSON.stringify(ordered.map(({ path, text }) => [path, text])));
  }

  get fingerprint(): string {
    return ChangeFilesValueObject.fingerprintOfFiles(this.files);
  }

  isRecordedIn(state: PublishedStateParams | null): boolean {
    return state?.files === this.fingerprint;
  }
}
