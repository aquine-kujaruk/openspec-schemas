import { describe, expect, it } from "vitest";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { ReadingArtifactAdapterInterface } from "../../infrastructure/adapter-interfaces/reading-artifact.adapter-interface.ts";
import { ReadingArtifactRepositoryImplementation } from "../../infrastructure/repository-implementations/reading-artifact.repository-implementation.ts";

const PLAN = "openspec/changes/add-orders/plan.md";
const SPEC = "openspec/changes/add-orders/specs/orders/list-orders/spec.md";

class InMemoryReadingArtifactAdapter implements ReadingArtifactAdapterInterface {
  readonly written = new Map<string, string>();
  private readonly files: Record<string, string>;

  constructor(files: Record<string, string> = {}) {
    this.files = files;
  }

  async getLanguage() { return { project: "es" }; }

  async readArtifact(path: string) { return path in this.files ? { fingerprint: `of ${this.files[path]}` } : null; }

  async readText(path: string) { return this.files[path] ?? null; }

  async listDeltaSpecs(plan: string) { return Object.keys(this.files).filter((path) => path !== plan && path.endsWith("/spec.md")).sort(); }

  readingPath(language: string, source: string) { return `/tmp/factory-reading/${language}/${source}`; }

  piecePath(source: string, phase?: number) { return `/tmp/factory-reading/pieces/${source}${phase === undefined ? "" : `#${phase}`}`; }

  async writePiece(path: string, text: string) { this.written.set(path, text); }

  async copyFile(path: string, copy: string) { this.written.set(copy, `the file ${path}`); }

  async readCopy(path: string) { return this.written.has(`${path}.source`) ? { fingerprint: this.written.get(`${path}.source`) } : null; }

  async recordFingerprint(path: string, fingerprint: string) { this.written.set(`${path}.source`, fingerprint); }
}

describe("the reading artifact repository", () => {
  const resource = () => new InMemoryReadingArtifactAdapter({ [PLAN]: "# Add orders\n", [SPEC]: "## ADDED Requirements\n" });

  it("gives what a plan says and what tells whether an artifact changed", async () => {
    const repository = new ReadingArtifactRepositoryImplementation(resource());

    expect(await repository.getText(PLAN)).toBe("# Add orders\n");
    expect(await repository.getArtifact(SPEC)).toEqual({ fingerprint: "of ## ADDED Requirements\n" });
    expect(await repository.getLanguage()).toEqual({ project: "es" });
  });

  it("gives a file that says nothing as an empty text", async () => {
    const repository = new ReadingArtifactRepositoryImplementation(new InMemoryReadingArtifactAdapter({ [PLAN]: "" }));

    expect(await repository.getText(PLAN)).toBe("");
  });

  it.each([
    ["the text", (repository: ReadingArtifactRepositoryImplementation) => repository.getText("openspec/changes/gone/plan.md")],
    ["the fingerprint", (repository: ReadingArtifactRepositoryImplementation) => repository.getArtifact("openspec/changes/gone/plan.md")],
  ])("refuses by name %s of an artifact that does not exist", async (_title, ask) => {
    const refused = await ask(new ReadingArtifactRepositoryImplementation(resource())).catch((failure: unknown) => failure);

    expect(refused).toBeInstanceOf(PlanningException);
    expect(refused).toMatchObject({ message: "openspec/changes/gone/plan.md does not exist", cause: { path: "openspec/changes/gone/plan.md" } });
  });

  it("lists the delta specs of a plan's change as its resource finds them", async () => {
    const repository = new ReadingArtifactRepositoryImplementation(resource());

    expect(await repository.listDeltaSpecs(PLAN)).toEqual([SPEC]);
    expect(await repository.listDeltaSpecs("openspec/changes/archive/2026-12-01-gone/plan.md")).toEqual([SPEC]);
  });

  it("names where a piece and a copy go, and writes the piece there", async () => {
    const files = resource();
    const repository = new ReadingArtifactRepositoryImplementation(files);

    expect(repository.piecePath(PLAN)).toBe(`/tmp/factory-reading/pieces/${PLAN}`);
    expect(repository.piecePath(PLAN, 2)).toBe(`/tmp/factory-reading/pieces/${PLAN}#2`);
    expect(repository.readingPath("es", PLAN)).toBe(`/tmp/factory-reading/es/${PLAN}`);

    await repository.writePiece(repository.piecePath(PLAN, 2), "### Phase 2: Step 2\n");

    expect(files.written.get(`/tmp/factory-reading/pieces/${PLAN}#2`)).toBe("### Phase 2: Step 2\n");
  });

  it("hands a picture over to the place of its copy", async () => {
    const files = resource();
    const repository = new ReadingArtifactRepositoryImplementation(files);
    const picture = "openspec/changes/add-orders/spikes/orders.png";

    await repository.placePicture(picture, repository.readingPath("es", picture));

    expect(files.written.get(`/tmp/factory-reading/es/${picture}`)).toBe(`the file ${picture}`);
  });

  it("keeps what a copy was written from, and knows a copy that is missing", async () => {
    const repository = new ReadingArtifactRepositoryImplementation(resource());
    const copy = repository.readingPath("es", PLAN);

    expect(await repository.readCopy(copy)).toBeNull();

    await repository.recordFingerprint(copy, "now");

    expect(await repository.readCopy(copy)).toEqual({ fingerprint: "now" });
  });
});
