import type { ArchiveFinding, ClosingOrder as Order, DeltaSpec, StandingChange, StandardizationRepositoryInterface } from "../../../application/repository-interfaces/standardization.repository-interface.ts";

type Certificate = Awaited<ReturnType<StandardizationRepositoryInterface["verdictOf"]>>;
type Finding = ArchiveFinding;
type Standing = Awaited<ReturnType<StandardizationRepositoryInterface["listStanding"]>>;

export type ClosingOrderFixture = Order & {
  plan: string;
  /** The checkpoints that do not hold. */
  lacking: string[];
  /** What the checkout keeps of its checkpoints. */
  records: string[];
  findings: Finding[];
  drawings: Record<string, string>;
  /** The delta specs as written, for a change that does more than add. */
  deltas?: Record<string, string>;
};

export class InMemoryStandardizationRepository implements StandardizationRepositoryInterface {
  private readonly orders = new Map<string, ClosingOrderFixture>();
  private readonly records = new Map<string, string[]>();
  private readonly standingFiles = new Map<string, string>();
  private readonly closedOrders = new Map<string, string>();
  private readonly drawings = new Map<string, string>();
  private readonly gauges = new Map<string, string>();
  readonly recordedFindings: Array<{ name: string; block: string; message: string }> = [];

  seed(workOrders: ClosingOrderFixture[]): void {
    for (const order of workOrders) {
      this.orders.set(order.name, order);
      this.records.set(order.name, order.records);
    }
  }

  seedStanding(path: string, text: string): void {
    this.standingFiles.set(path, text);
  }

  async listOrders(): Promise<Order[]> {
    return [...this.orders.values()].reverse().map(({ name, created, products }) => ({
      name, created, products,
    }));
  }

  async verdictOf(name: string): Promise<Certificate> {
    const lacking = this.orders.get(name)?.lacking ?? [];

    return { verdict: lacking.length ? "not verified" : "verified", lacking };
  }

  async dropRecords(name: string): Promise<void> {
    this.records.delete(name);
  }

  recordsOf(name: string): string[] {
    return this.records.get(name) ?? [];
  }

  async validateWorkOrder(name: string): Promise<Finding[]> {
    return this.orders.get(name)?.findings ?? [];
  }

  async readPlan(name: string): Promise<string> {
    return this.orders.get(name)?.plan ?? "";
  }

  async listDeltas(name: string): Promise<DeltaSpec[]> {
    const order = this.orders.get(name);
    const added = Object.entries(order?.drawings ?? {}).map(([path, text]) => [path, `## ADDED Requirements\n\n${text}`] as const);

    return Object.entries(order?.deltas ?? Object.fromEntries(added)).map(([path, text]) => ({ path: this.specPath(path), text }));
  }

  async listStanding(): Promise<Standing> {
    const decisions: Standing["standing"]["decisions"] = new Map();
    const procedures: Standing["standing"]["procedures"] = new Map();

    for (const [file, content] of this.standingFiles) {
      for (const match of content.matchAll(/^### (Decision|Procedure): (\S+)/gm)) {
        const output = match[1] === "Decision" ? decisions : procedures;
        output.set(match[2]!, { file });
      }
    }

    return { standing: { decisions, procedures }, folders: { Decision: "openspec/adr", Procedure: "openspec/runbooks" } };
  }

  async readStandingFile(path: string): Promise<string | null> {
    const drawing = this.drawings.get(this.drawingAt(path));
    if (drawing !== undefined) return drawing;

    return this.standingFiles.get(path) ?? null;
  }

  async recordFinding(name: string, block: string, message: string): Promise<void> {
    this.recordedFindings.push({ name, block, message });
  }

  async writeStandingFile(path: string, text: StandingChange["after"]): Promise<void> {
    if (text !== null && this.drawings.has(this.drawingAt(path))) this.drawings.set(this.drawingAt(path), text);
    else if (text === null) this.standingFiles.delete(path);
    else this.standingFiles.set(path, text);
  }

  async closeArchive(name: string, origin: string): Promise<{ success: boolean; output: string }> {
    const order = this.orders.get(name);
    if (!order) return { success: false, output: `Unknown work order ${name}` };
    this.closedOrders.set(origin, order.plan);
    for (const [path, text] of Object.entries(order.drawings)) this.drawings.set(path, text);
    this.orders.delete(name);

    return { success: true, output: "" };
  }

  async makeGauges(): Promise<void> {
    for (const [path, revision] of this.drawings) this.gauges.set(path, revision);
  }

  async removeArchived(origin: string): Promise<void> {
    this.closedOrders.delete(origin);
  }

  seedDrawing(path: string, text: string): void {
    this.drawings.set(path, text);
  }

  today(): string {
    return "2026-11-17";
  }

  readClosedPlan(origin: string): string | undefined {
    return this.closedOrders.get(origin);
  }

  readDrawing(path: string): string | undefined {
    return this.drawings.get(path);
  }

  drawingCount(): number {
    return this.drawings.size;
  }

  gaugeCount(): number {
    return this.gauges.size;
  }

  private specPath(drawing: string): string {
    return `openspec/specs/${drawing}/spec.md`;
  }

  private drawingAt(path: string): string {
    return path.replace(/^openspec\/specs\/|\/spec\.md$/g, "");
  }

  staleGaugeCount(): number {
    return [...this.drawings].filter(([path, revision]) => this.gauges.get(path) !== revision).length;
  }
}
