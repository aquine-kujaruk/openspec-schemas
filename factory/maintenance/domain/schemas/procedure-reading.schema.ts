import { z } from "zod";

export const NeedKind = { Script: "script", Binary: "binary", File: "file" } as const;

const NeedKindSchema = z.enum(NeedKind);

const ProcedureNeedSchema = z.discriminatedUnion("kind", [
  z.object({ kind: NeedKindSchema.extract(["Script"]), name: z.string() }),
  z.object({ kind: NeedKindSchema.extract(["Binary"]), name: z.string() }),
  z.object({ kind: NeedKindSchema.extract(["File"]), path: z.string() }),
]);

export type ProcedureNeedParams = z.infer<typeof ProcedureNeedSchema>;

const ProcedureRunSchema = z.object({ command: z.string(), need: ProcedureNeedSchema });
export type ProcedureRunParams = z.infer<typeof ProcedureRunSchema>;

const EquipmentProcedureSchema = z.object({
  file: z.string(),
  body: z.string(),
  keys: z.array(z.string()).optional(),
});

export type EquipmentProcedureParams = z.infer<typeof EquipmentProcedureSchema>;

/** A text of the project that tells an agent what to do, and how to name it. */
const InstructionTextSchema = z.object({ named: z.string(), file: z.string(), body: z.string() });
export type InstructionTextParams = z.infer<typeof InstructionTextSchema>;

export type EquipmentHoldings = {
  scripts: Set<string>;
  binaries: (name: string) => boolean;
  file: (path: string) => boolean;
};
