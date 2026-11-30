import { z } from "zod";

const PlatformSchema = z.object({ name: z.string(), all: z.array(z.string()), persistence: z.array(z.string()) });
export type PlatformParams = z.infer<typeof PlatformSchema>;


export const node: PlatformParams = {
  name: "node",
  all: [
    "process",
    "fetch",
    "WebSocket",
    "navigator",
    "localStorage",
    "sessionStorage",
  ],
  persistence: ["fetch", "WebSocket", "localStorage", "sessionStorage"],
};

export const web: PlatformParams = {
  name: "web",
  all: [
    "window",
    "document",
    "localStorage",
    "sessionStorage",
    "navigator",
    "location",
    "history",
    "fetch",
  ],
  persistence: ["localStorage", "sessionStorage", "navigator", "fetch"],
};

export const PLATFORMS: Record<string, PlatformParams> = { node, web };
