import type { CheckpointDeclaration } from "factory/sdk";

/** The seven checkpoints that verify a change of any schema. A project adds its own under `verification.checkpoints`. */
export const checkpoints: CheckpointDeclaration[] = [
  { name: "certificates", waitsFor: [], reads: ["certificates"], run: { kind: "certificates" } },
  { name: "tasks", waitsFor: [], reads: ["plan", "changes"], run: { kind: "tasks" } },
  { name: "scenarios", waitsFor: ["certificates"], reads: ["specs", "certificates"], run: { kind: "scenarios" } },
  {
    name: "tests-prove-plan", waitsFor: ["scenarios"], reads: ["specs", "tests"],
    run: { kind: "inspection", families: ["hollow-test", "weakened-test", "double-diverges"] },
  },
  {
    name: "code-follows-plan", waitsFor: ["certificates"], reads: ["plan", "specs", "code", "rubric"],
    run: { kind: "inspection", families: ["spec-gap", "interleaving", "input-boundary", "rubric"] },
  },
  { name: "walk", waitsFor: ["certificates"], reads: ["procedures", "product"], run: { kind: "walk", families: ["walk-step", "screen-differs"] } },
  { name: "audit", waitsFor: ["certificates"], reads: ["code", "rubric"], run: { kind: "audit" } },
];
