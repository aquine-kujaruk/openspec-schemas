import { z } from "zod";

export const ProtectedAreaKind = {
  PlantConfiguration: "plant configuration",
  Gauges: "gauges",
  InstalledProcesses: "installed processes",
  StandardWork: "standard work",
  WorkInstructions: "work instructions",
  Controls: "controls",
  InstalledCommand: "installed command",
  ClosedWorkOrders: "closed work orders",
  ProjectAddition: "project addition",
} as const;

export const ProtectedAreaSchema = z.object({
  kind: z.enum(ProtectedAreaKind),
  name: z.string(),
  patterns: z.array(z.string()),
  guidance: z.string(),
  suffix: z.string().optional(),
  regularExpression: z.boolean().optional(),
});

export type ProtectedAreaParams = z.input<typeof ProtectedAreaSchema>;
