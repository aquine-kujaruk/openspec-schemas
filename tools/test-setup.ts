import { project as architectureproject } from "../factory/plant.ts";
const { initialize } = architectureproject;
await initialize();
const keyVariable = architectureproject.config.review.keyVariable;
if (process.env[keyVariable] === undefined) {
  const { environment } = await import("../factory/shared/infrastructure/adapters/environment.adapter.ts");
  const value = environment.loadEnv(process.cwd(), process.env)[keyVariable];
  if (value !== undefined) process.env[keyVariable] = value;
}
