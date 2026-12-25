import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuthorizationSchema, type AuthorizationParams, type RefusalParams } from "../schemas/authorization.schema.ts";
import type { ProtectedAreaValueObject } from "./protected-area.value-object.ts";

export class AuthorizationValueObject {
  readonly blockedBy?: ProtectedAreaValueObject;
  readonly refusals!: RefusalParams[];

  constructor(props: AuthorizationParams) {
    validateSchema(this, AuthorizationSchema, props);
  }

  /** The authorization of one write whose files stand in several projects: every refusal, and the first protected area that blocked one. */
  static all(parts: AuthorizationValueObject[]): AuthorizationValueObject {
    const [only, ...others] = parts;
    if (only && !others.length) return only;

    return new AuthorizationValueObject({
      blockedBy: parts.find(({ blockedBy }) => blockedBy)?.blockedBy,
      refusals: parts.flatMap(({ refusals }) => refusals),
    });
  }

  /** What another factory answered about `paths`: each reason it gave is a refusal of them all. */
  static answered(paths: string[], reasons: string[]): AuthorizationValueObject {
    return new AuthorizationValueObject({ refusals: reasons.map((reason) => ({ path: paths.join(", "), reason })) });
  }

  get allowed(): boolean {
    return this.refusals.length === 0;
  }

  /** The same authorization for files that stand in another project than the session's: each reason opens by naming it. */
  standingIn(project: string): AuthorizationValueObject {
    return new AuthorizationValueObject({
      blockedBy: this.blockedBy,
      refusals: this.refusals.map((refusal) => ({ ...refusal, reason: `In the project at ${project}: ${refusal.reason}` })),
    });
  }
}
