import { z } from "zod";

export const ReleasedWorkOrderRecordSchema = z.object({
  name: z.string(),
  process: z.string(),
  builds: z.boolean(),
  line: z.string().optional(),
});

export type ReleasedWorkOrderPort = () => Promise<unknown>;
