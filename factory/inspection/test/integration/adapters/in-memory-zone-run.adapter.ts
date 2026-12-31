import type { PassedTestResponse, ZoneResponse, ZoneRunAdapterInterface } from "../../../infrastructure/adapter-interfaces/zone-run.adapter-interface.ts";

/** Runs that pass with one rule and one test, but for the checks the test breaks. */
export class InMemoryZoneRunAdapter implements ZoneRunAdapterInterface {
  private readonly broken = new Set<string>();
  readonly runs: string[] = [];

  /** Breaks a check: `rules`, `whole` or a kind of test. */
  break(check: string): void {
    this.broken.add(check);
  }

  private ran(check: string, { module, workstream }: Partial<ZoneResponse>) {
    this.runs.push([check, module, workstream].filter(Boolean).join(" "));

    return this.broken.has(check) ? { status: 1, output: `${check} failed` } : { status: 0, output: "" };
  }

  async rules(zone: ZoneResponse) {
    return { ...this.ran("rules", zone), count: 1 };
  }

  async tests(zone: ZoneResponse, kind: string) {
    const run = this.ran(kind, zone);
    const test: PassedTestResponse = { file: `src/${zone.module}/${kind}.test.ts`, group: "Invoices are paid", title: "pays an invoice" };

    return { ...run, passed: run.status === 0 ? [test] : [], failed: run.status === 0 ? [] : [test] };
  }

  async wholeChecks() {
    return { ...this.ran("whole", {}), count: 1 };
  }
}
