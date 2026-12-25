/** What each work center runs: in a change of several products, in the one it belongs to. */
export const centers = [
  { workstream: "app-domain", line: undefined },
  { workstream: "app-domain", line: "api" },
  { workstream: "app-domain", line: "web" },
];

/** The commands an adapter was asked for, each with the product it ran in. */
export const recordRuns = () => {
  const ran: { args: string[]; line?: string }[] = [];

  return {
    ran,
    run: async (args: string[], line?: string) => (ran.push({ args, line }), { status: 0, output: "" }),
    runEach: async (args: string[]) => (ran.push({ args }), [{ status: 0, output: "", line: "api" }, { status: 1, output: "stale", line: "web" }]),
  };
};
