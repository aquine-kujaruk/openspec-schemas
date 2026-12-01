export type FailureKind = "refused" | "invalid" | "broken";

export type ControllerResult<Data = unknown> = {
  data?: Data;
  lines?: string[];
  warnings?: string[];
  failure?: { kind: FailureKind; message: string };
};
