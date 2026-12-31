import type { TopologyParams } from "../../../../shared/domain/schemas/route.schema.ts";
import type { ZoneParams } from "../../../domain/schemas/certificate.schema.ts";

export type Stream = { id: string; tests: ZoneParams["kinds"]; acrossModules?: boolean };

export const BACKEND: Stream[] = [
  { id: "app-domain", tests: ["acceptance", "unit"] },
  { id: "infrastructure", tests: ["integration"] },
  { id: "adapters", tests: [] },
  { id: "backend-framework", tests: ["e2e"] },
  { id: "modules", tests: [], acrossModules: true },
];

const CORE = ["app-domain", "infrastructure", "adapters"];
export const TOPOLOGY: TopologyParams = { "backend-framework": CORE, "react-framework": CORE, modules: [...CORE, "backend-framework", "react-framework"] };

/** The zones of a product: each workstream in each module, what one proves over the whole product, and the checks of all of it. */
export const zonesOf = (streams: Stream[], modules: string[], product?: string): ZoneParams[] => {
  const zone = (name: string, given: Partial<ZoneParams> & { module?: string }): ZoneParams => {
    const { module, ...rest } = given;

    return { subject: { ...(product ? { product } : {}), ...(module ? { module } : {}), name }, rules: false, kinds: [], wholeChecks: false, ...rest };
  };

  return [
    ...streams.flatMap(({ id, tests, acrossModules }) => [
      ...(acrossModules ? [zone(id, { workstream: id, rules: true })]
        : modules.map((module) => zone(id, { module, workstream: id, rules: true, kinds: tests.filter((kind) => kind !== "e2e") }))),
      ...(tests.includes("e2e") ? [zone(id, { workstream: id, kinds: ["e2e"] })] : []),
    ]),
    zone("whole", { wholeChecks: true }),
  ];
};

export const isZone = (name: string, module?: string) => ({ subject }: ZoneParams): boolean => subject.name === name && subject.module === module;

export const isEndToEnd = ({ kinds }: ZoneParams): boolean => kinds.includes("e2e");

/** The zone a sentence names: `app-domain of billing`, or what is proved over the whole product. */
export const zoneNamed = (said: string) => {
  const over: Record<string, (zone: ZoneParams) => boolean> = {
    "the end-to-end tests": isEndToEnd,
    "the whole-product checks": ({ wholeChecks }) => wholeChecks,
    "the rules across modules": isZone("modules"),
  };

  const [name, module] = said.split(" of ");

  return over[said] ?? isZone(name!, module);
};
