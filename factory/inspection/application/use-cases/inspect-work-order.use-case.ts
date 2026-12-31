import { VerificationAggregate } from "../../domain/aggregates/verification.aggregate.ts";
import { CheckpointRecordEntity } from "../../domain/entities/checkpoint-record.entity.ts";
import { FinalInspectionEntity } from "../../domain/entities/final-inspection.entity.ts";
import type { StageCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import { CheckpointKindSchema, type CellParams, type CheckpointFaultParams, type CheckpointKindParams, type CheckpointRecordParams, type RaisedParams, type VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import type { LineRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { CheckFailureParams } from "../../domain/schemas/quality-certificate.schema.ts";
import type { TaskProofParams } from "../../domain/schemas/task-proof.schema.ts";
import { CheckpointRouteValueObject } from "../../domain/value-objects/checkpoint-route.value-object.ts";
import { ProcedureEvidenceValueObject } from "../../domain/value-objects/procedure-evidence.value-object.ts";
import type { CheckpointRepositoryInterface } from "../repository-interfaces/checkpoint.repository-interface.ts";
import type { FinalInspectionRepositoryInterface } from "../repository-interfaces/final-inspection.repository-interface.ts";
import { BriefCheckpointUseCase } from "./brief-checkpoint.use-case.ts";

/** What the command knows of the change before it judges a checkpoint. */
type InspectionFacts = { checkOnly: boolean; inspection: FinalInspectionEntity; certification: StageCertificationParams | undefined; tasks: TaskProofParams[]; proved: string[] };

type Judged = { work: CheckpointRecordEntity; cells: CellParams[]; open: number; note?: string };

export class InspectWorkOrderUseCase {
  private readonly records: FinalInspectionRepositoryInterface;
  private readonly checkpoints: CheckpointRepositoryInterface;
  private readonly briefing: BriefCheckpointUseCase;

  constructor(records: FinalInspectionRepositoryInterface, checkpoints: CheckpointRepositoryInterface) {
    this.records = records;
    this.checkpoints = checkpoints;
    this.briefing = new BriefCheckpointUseCase(checkpoints);
  }

  async execute(name: string, options: { checkOnly: boolean; proved: string[] }): Promise<VerdictParams | { refused: CheckpointFaultParams[] }> {
    const route = CheckpointRouteValueObject.from(await this.checkpoints.declaredFor(name));
    if (route.faults.length) return { refused: route.faults };

    const facts = await this.factsOf(name, route, options);
    const judged: Judged[] = [];

    for (const declaration of route.checkpoints) {
      const held = judged.filter(({ work }) => work.current).map(({ work }) => work.declaration.name);
      const work = await this.briefing.workOf(name, declaration);
      const mayRun = !facts.checkOnly && !work.current && declaration.waitsFor.every((awaited) => held.includes(awaited));
      judged.push(await this.judge(work, facts, mayRun));
    }

    const works = judged.map(({ work }) => work);
    const walk = judged.find(({ work }) => work.runsAs(CheckpointKindSchema.enum.walk));
    const procedures = ProcedureEvidenceValueObject.from(facts.inspection.procedures, walk?.cells ?? [], walk?.work.answered(walk.cells));
    const scenarios = works.find((work) => work.runsAs(CheckpointKindSchema.enum.scenarios))?.scenarios;

    const verification = VerificationAggregate.from({
      change: name, route, records: works,
      open: Object.fromEntries(judged.map(({ work, open }) => [work.declaration.name, open])),
      notes: Object.fromEntries(judged.flatMap(({ work, note }) => note ? [[work.declaration.name, note]] : [])),
    });

    const verdict: VerdictParams = {
      change: name, verdict: verification.verdict, checkpoints: verification.readings,
      raised: InspectWorkOrderUseCase.withUnwalked(verification.raisedBy(await this.ownersOf(name, judged, facts)), walk?.work.current ? [] : procedures),
      proof: {
        scenarios: scenarios ?? facts.inspection.scenarioResults(facts.certification ? FinalInspectionEntity.testsOf(facts.certification) : [], facts.proved),
        e2e: facts.certification ? FinalInspectionEntity.endToEndOf(facts.certification) : [],
        tasks: facts.tasks, procedures,
      },
    };

    return facts.checkOnly ? verdict : { ...verdict, evidence: await this.checkpoints.writeEvidence(verdict, works.flatMap(({ kept }) => kept ?? [])) };
  }

  /** The certification runs what no commit attests only when its checkpoint does not hold and the change is not only checked. */
  private async factsOf(name: string, route: CheckpointRouteValueObject, { checkOnly, proved }: { checkOnly: boolean; proved: string[] }): Promise<InspectionFacts> {
    const inspection = new FinalInspectionEntity(await this.records.loadInspection(name));
    const works = await Promise.all(route.checkpoints.map((declaration) => this.briefing.workOf(name, declaration)));
    const certified = works.every((work) => work.current || !work.runsAs(CheckpointKindSchema.enum.certificates));
    const named = inspection.namedPaths;

    return {
      checkOnly, inspection, proved,
      certification: inspection.builds ? await this.checkpoints.certify(name, { checkOnly: checkOnly || certified }) : undefined,
      tasks: inspection.taskProofs({
        changed: await this.records.changedPaths(),
        known: await this.records.knownPaths(),
        ignored: await this.records.ignoredPaths(named),
        present: await this.records.presentPaths(named),
      }),
    };
  }

  /** One checkpoint, run or closed when it may be, and attested when it passes. */
  private async judge(work: CheckpointRecordEntity, facts: InspectionFacts, mayRun: boolean): Promise<Judged> {
    const { cells, open } = work.isInspected ? await this.briefing.tableOf(work) : { cells: [], open: [] };
    const left = CheckpointRecordEntity.required(open);
    const record = mayRun && !left.length ? work.passed ?? await this.recordOf(work, facts) : undefined;
    if (!record) return { work, cells, open: left.length };

    await this.checkpoints.keep(record);
    const after = work.after(record);
    if (!after.passed) return { work: after, cells, open: 0 };

    const attested = await this.checkpoints.attest(record);
    if ("commit" in attested) return { work: work.after(record, attested.commit), cells, open: 0 };

    return { work: after, cells, open: 0, note: `it passed and no commit attests it while these files are not committed: ${attested.refused.join(", ")}` };
  }

  private async recordOf(work: CheckpointRecordEntity, facts: InspectionFacts): Promise<CheckpointRecordParams> {
    const judges: Record<CheckpointKindParams, () => Promise<CheckpointRecordParams> | CheckpointRecordParams> = {
      certificates: async () => work.concluded({ failures: await this.certificateFailures(facts) }),
      scenarios: () => this.scenariosOf(work, facts),
      tasks: () => work.concluded({ failures: facts.inspection.taskFailures(facts.tasks) }),
      command: async () => work.commanded(await this.checkpoints.runCommand(work.command)),
      audit: async () => work.needsReview ? work.audited(await this.checkpoints.runAudit(work.change)) : work.close([]),
      inspection: () => work.close([]),
      walk: () => work.close([]),
    };

    return judges[work.declaration.run.kind]();
  }

  private async scenariosOf(work: CheckpointRecordEntity, { inspection, certification, proved }: InspectionFacts): Promise<CheckpointRecordParams> {
    const suites = inspection.suites();
    const ran = [...(certification ? FinalInspectionEntity.testsOf(certification) : []), ...(suites.length ? await this.records.runGauges(suites) : [])];
    const scenarios = inspection.scenarioResults(ran, proved);
    const stale = inspection.freshnessFailures(await this.records.checkFreshness());

    return work.concluded({ failures: [...stale, ...inspection.scenarioFailures(scenarios)], scenarios });
  }

  private async certificateFailures({ inspection, certification }: InspectionFacts): Promise<CheckFailureParams[]> {
    if (!certification) return [];
    const { failures, whole } = inspection.failingZones(certification);
    const placed = await Promise.all(whole.map((check) => this.placeFailure(inspection, check)));
    const failing = [...failures, ...placed.flat(), ...inspection.endToEndFailures(FinalInspectionEntity.endToEndOf(certification))];

    return failing.length ? failing : inspection.uncertified(certification);
  }

  /** A failed check of the whole product, on the workstreams that own the files it names. */
  private async placeFailure(inspection: FinalInspectionEntity, check: LineRunParams): Promise<CheckFailureParams[]> {
    const owners = await Promise.all(FinalInspectionEntity.filesNamedIn(check.output).map(async (file) => {
      const workstream = await this.records.findWorkstream(file, check.line);

      return workstream ? [{ workstream, file }] : [];
    }));

    return inspection.wholeFailures(owners.flat(), check);
  }

  /** Who answers for what a standing finding names: the procedure of its step, the workstream its check failed on, or whoever owns its file. */
  private async ownersOf(name: string, judged: Judged[], { inspection, certification }: InspectionFacts) {
    const owners = new Map<string, { phase?: number; workstream: string }>();

    for (const { cell, unit } of judged.flatMap(({ cells }) => cells)) {
      const slug = ProcedureEvidenceValueObject.slugOf(unit);
      if (slug) owners.set(cell, { workstream: slug });
    }

    for (const { namesWorkstreams, standing } of judged.map(({ work }) => work)) {
      for (const { cell, file } of standing) {
        if (namesWorkstreams && cell !== name) owners.set(cell, { workstream: cell, phase: inspection.phaseOf(cell, certification) });
        const owner = file && !owners.has(file) ? await this.checkpoints.ownerOf(name, file) : undefined;
        if (file && owner) owners.set(file, owner);
      }
    }

    return (named: string) => owners.get(named);
  }

  /** A procedure that may be walked and was not is raised by its name, unless one of its steps already is. */
  private static withUnwalked(raised: RaisedParams[], procedures: ProcedureEvidenceValueObject[]): RaisedParams[] {
    const unwalked = procedures.filter(({ slug, isUnwalked }) => isUnwalked && !raised.some(({ names }) => names === slug));

    return [...raised, ...[...new Set(unwalked.map(({ slug }) => slug))].map((slug) => ({
      names: slug, findings: unwalked.filter((procedure) => procedure.slug === slug).map(({ env }) => ({ finding: `${slug}@${env}`, says: `the procedure ${slug} was not executed in ${env}: a step of it has no answer` })),
    }))];
  }
}
