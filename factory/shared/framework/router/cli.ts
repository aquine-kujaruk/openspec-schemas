import type { Commands, CliHost } from "../../infrastructure/adapter-interfaces/terminal.adapter-interface.ts";

export const runCli = async (
  given: string[],
  own: Commands,
  host: CliHost,
): Promise<number> => {
  const extra = await host.extraCommands();
  const commands = { ...own, ...extra };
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

  if (
    handler.product &&
    !host.selectedProduct()
  ) {
    const products = await host.products();

    if (products.length > 1) {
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

  return handler.run(args);
};
