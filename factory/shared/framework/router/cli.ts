import type { Command as ExtraCommand, CliHost } from "../../infrastructure/adapter-interfaces/terminal.adapter-interface.ts";
import type { ControllerResult, FailureKind } from "./controller-result.ts";
import type { CliRequest } from "./index.ts";

type Command = ExtraCommand & {
  input?: boolean;
  handle?: (request: CliRequest) => Promise<ControllerResult>;
};

export type Commands = Record<string, Command>;

const EXIT_CODES: Record<FailureKind, number> = { refused: 2, invalid: 2, broken: 1 };

/** The request a controller receives: what the command line gives, with the piped input parsed when the command reads it. */
export const requestOf = async (command: string, args: string[], host: CliHost, reads = false): Promise<CliRequest> => {
  const text = reads ? host.readInput().trim() : "";

  return {
    command,
    args,
    input: text ? (JSON.parse(text) as Record<string, unknown>) : {},
    workingDirectory: host.workingDirectory(),
    projectDirectory: host.projectDirectory(),
  };
};

/** Turns a controller's result into output and an exit code: the only place a failure kind becomes a number. */
export const answer = (result: ControllerResult, host: CliHost): number => {
  for (const line of result.lines ?? []) host.say(line);
  for (const warning of result.warnings ?? []) host.warn(warning);
  if (result.failure?.message) host.warn(result.failure.message);

  return result.failure ? EXIT_CODES[result.failure.kind] : 0;
};

export const runCli = async (
  given: string[],
  own: Commands,
  host: CliHost,
): Promise<number> => {
  const extra = await host.extraCommands();
  const commands: Commands = { ...own, ...extra };
  const first = given[0];
  const global = first === undefined || first.startsWith("-") || first === "help" || Object.hasOwn(extra, first);
  const command = global || !given[1] ? first : given.slice(0, 2).join(" ");
  const rest = given.slice(global ? 1 : 2);

  const usage = (only?: string): string =>
    (only && commands[only] ? [commands[only]!] : Object.values(commands))
      .map((command) => `factory ${command.usage}`)
      .join("\n");

  const index = rest.indexOf("--product");

  const args =
    index === -1 ? rest : rest.filter((unused, i) => i !== index && i !== index + 1);

  if (index !== -1) {
    if (!rest[index + 1]) {
      host.warn("--product needs the name of a product");

      return 2;
    }

    host.selectProduct(rest[index + 1]!);
  }

  if (command === "--version" || command === "-v") {
    host.say(host.version());

    return 0;
  }

  if (["help", "--help", "-h"].includes(command ?? "")) {
    host.say(usage(rest.join(" ")));

    return 0;
  }

  const handler = command && commands[command];

  if (
    handler &&
    command !== "openspec run" &&
    args.some((argument) => argument === "--help" || argument === "-h")
  ) {
    host.say(usage(command));

    return 0;
  }

  if (!handler) {
    host.warn(`Unknown command: ${command ?? "(none)"}. Commands:\n${usage()}`);

    return 2;
  }

  if (handler.product) {
    const selected = host.selectedProduct();
    const legacy = (await host.legacyProducts()).filter(({ name }) => !selected || name === selected);

    for (const { name } of legacy)
      host.say(`■ product ${name}: legacy, unchecked (delete it when its migration ends, or keep it on purpose)`);

    if (selected && legacy.length) return 0;

    const products = selected ? [] : await host.products();

    if (!selected && (products.length > 1 || legacy.length)) {
      let status = 0;
      const failing: string[] = [];

      for (const { name } of products) {
        host.say(`\n■ product ${name}`);
        const code = host.runForProduct(name, command!, args);
        status = Math.max(status, code);
        if (code) failing.push(name);
      }

      host.say(
        failing.length
          ? `\nfailing products: ${failing.join(", ")}`
          : "\nevery product passes",
      );

      return status;
    }
  }

  if (handler.handle) {
    const result = await handler.handle(await requestOf(command!, args, host, handler.input));

    return answer(result, host);
  }

  return handler.run ? handler.run(args) : 2;
};
