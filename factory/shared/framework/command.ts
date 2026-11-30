export const optionValues = (args: readonly string[], flag: string): string[] =>
  args.flatMap((arg, index) => arg === flag && args[index + 1] !== undefined ? [args[index + 1]!] : []);
