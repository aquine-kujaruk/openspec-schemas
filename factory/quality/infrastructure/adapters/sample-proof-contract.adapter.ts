import type { Findings } from "./sample-findings.adapter.ts";
import type * as SampleExpectedContractAdapterModule from "./sample-expected-contract.adapter.ts";
import type * as SampleFileContractAdapterModule from "./sample-file-contract.adapter.ts";

export declare const expectations: (path: string) => {
  check: (name: string, rule: string, reported: Findings) => void;
};

export type ExpectationsPorts = {
  parseExampleFile: (typeof SampleFileContractAdapterModule)["parseExampleFile"];
  findingLines: (typeof SampleExpectedContractAdapterModule)["findingLines"];
};
