import { fileURLToPath } from "node:url";
import { isAbsolute, win32 } from "node:path";
import { z } from "zod";
import { FileSystemAdapter } from "../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ProtectedAreaKind, type ProtectedAreaParams } from "../domain/schemas/protected-area.schema.ts";

const LayoutAreaSchema = z.object({
  kind: z.enum(ProtectedAreaKind),
  name: z.string().min(1),
  paths: z.array(z.string()).min(1),
  guidance: z.string().min(1),
  suffix: z.string().optional(),
  regularExpression: z.boolean().optional(),
});

export const LayoutSchema = z.array(LayoutAreaSchema);
export type LayoutParams = z.infer<typeof LayoutSchema>;

const AdditionalAreaSchema = z.strictObject({
  name: z.string().trim().min(1),
  paths: z.array(z.string().trim().min(1)).min(1),
  guidance: z.string().trim().min(1),
});

const fileSystem = new FileSystemAdapter();

const layout: LayoutParams = LayoutSchema.parse(JSON.parse(fileSystem.readFileSync(
  fileURLToPath(new URL("./layout.json", import.meta.url)), "utf8",
)));

function addedArea(raw: unknown): ProtectedAreaParams[] {
  const parsed = AdditionalAreaSchema.safeParse(raw);
  if (!parsed.success) return [];
  const { name, paths, guidance } = parsed.data;
  const patterns = paths.map((path) => path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, ""));

  if (patterns.some((path) => !path || path === "." || path.startsWith("!") || isAbsolute(path) || win32.isAbsolute(path) || path.split("/").includes(".."))) return [];

  return [{ kind: ProtectedAreaKind.ProjectAddition, name, patterns, guidance }];
}

export function protectedAreas(acceptance: string[], additions: unknown = []): ProtectedAreaParams[] {
  return [
    ...layout.map(({ paths, ...area }) => ({
      ...area,
      patterns: paths.flatMap((path) => path === "{acceptance}" ? acceptance : [path]),
    })),
    ...(Array.isArray(additions) ? additions.flatMap(addedArea) : []),
  ];
}
