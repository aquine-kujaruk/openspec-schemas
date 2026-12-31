import type { InspectionController } from "../controllers/inspection.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  moduleCheck: { command: "module check", usage: "module check <module> [--workstream <id>] [--product <name>]: checks the rules and tests of one module that changed since they passed", product: true, uses: () => ({ checkout: "reading" }) },
  certify: { command: "stage certify", usage: "stage certify <change> [<phase>] [--check] [--json]: proves what each phase built and closes it with a commit that attests it", uses: (args) => ({ checkout: args.includes("--check") ? "reading" : "writing" }) },
  certifyLine: { command: "line certify", usage: "line certify [--check] [--prove] [--json] [--product <name>]: proves a whole product and attests it with a commit", product: true, uses: (args) => ({ checkout: args.includes("--check") || args.includes("--prove") ? "reading" : "writing" }) },
  verify: { command: "work-order inspect", usage: "work-order inspect <change> [--check] [--json] [--proved <spec>]: runs the checkpoints that wait for nothing and says whether the change is verified", uses: (args) => ({ checkout: args.includes("--check") ? "reading" : "writing" }) },
  brief: { command: "checkpoint brief", usage: "checkpoint brief <change> <checkpoint> [--family <family>] [--part <number>] [--finding <finding>] [--json]: gives an inspector the open cells of one family, the findings to judge or the families of the checkpoint", uses: () => ({ checkout: "reading" }) },
  answer: { command: "checkpoint answer", usage: "checkpoint answer <change> <checkpoint> --from <file>: takes what an inspector hands in, as plain lines or as JSON, from the standard input with --from -", uses: () => ({ checkout: "writing" }) },
  rules: { command: "standard compare", usage: "standard compare [--json] [--product <name>]: lists the changed standards and where they fail", uses: () => ({ checkout: "reading" }) },
  check: { command: "line check", usage: "line check [--workstream <id>] [--product <name>]: checks the standards for a line", product: true, uses: () => ({ checkout: "reading" }) },
  generate: { command: "gauge make", usage: "gauge make [--check] [--product <name>]: makes acceptance gauges from the drawings", product: true, uses: (args) => ({ checkout: args.includes("--check") ? "reading" : "writing" }) },
  test: { command: "gauge run", usage: "gauge run <acceptance|integration|unit|e2e> [--module <module>] [--report <file>] [--product <name>]: runs one kind of gauge", product: true, uses: () => ({ checkout: "reading" }) },
  gate: { command: "stage hold", usage: "stage hold [--helper]: judges whether an operator can finish", input: true },
  wait: { command: "stage wait", usage: "stage wait <change> --on <helper|person>: records that the phase being built waits on a helper or on the person" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof InspectionController) => [
  { source: sources.moduleCheck, controller, method: controller.checkModule.name },
  { source: sources.certify, controller, method: controller.certify.name },
  { source: sources.certifyLine, controller, method: controller.certifyLine.name },
  { source: sources.verify, controller, method: controller.verify.name },
  { source: sources.brief, controller, method: controller.briefCheckpoint.name },
  { source: sources.answer, controller, method: controller.answerCheckpoint.name },
  { source: sources.rules, controller, method: controller.rules.name },
  { source: sources.check, controller, method: controller.check.name },
  { source: sources.generate, controller, method: controller.generate.name },
  { source: sources.test, controller, method: controller.test.name },
  { source: sources.gate, controller, method: controller.gate.name },
  { source: sources.wait, controller, method: controller.wait.name },
] satisfies readonly Route<CliSource>[];
