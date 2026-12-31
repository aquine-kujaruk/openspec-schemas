import { describe, expect, it } from "vitest";
import { ZoneCertificateEntity } from "../../../../domain/entities/zone-certificate.entity.ts";
import type { AttestedParams, CertificatePartParams, ZoneParams } from "../../../../domain/schemas/certificate.schema.ts";

const zone: ZoneParams = { subject: { module: "billing", name: "app-domain" }, workstream: "app-domain", rules: true, kinds: ["unit"], wholeChecks: false };
const proved = (moved: CertificatePartParams[] = [], commit?: string): AttestedParams => ({ passed: [{ check: "unit", count: 2 }], moved, ...(commit ? { commit } : {}) });
const passes = { passed: [{ check: "unit", count: 3 }], failed: [], findings: [] };

describe("the state of a zone", () => {
  it.each([
    { given: "nothing attests it", props: {}, state: "missing", attested: false },
    { given: "a commit holds", props: { attested: proved([], "c01") }, state: "current", attested: true },
    { given: "what decides it moved since its commit", props: { attested: proved(["files"], "c01") }, state: "stale", attested: false },
    { given: "only the checkout remembers it", props: { remembered: proved() }, state: "current", attested: false },
    { given: "its commit is stale and the checkout remembers a later run", props: { attested: proved(["files"], "c01"), remembered: proved() }, state: "current", attested: false },
    { given: "it ran and passed", props: { run: passes }, state: "current", attested: false },
    { given: "it ran and failed, though a commit attests it", props: { attested: proved([], "c01"), run: { ...passes, findings: ["a rule is broken"] } }, state: "failed", attested: false },
  ])("is $state when $given", ({ props, state, attested }) => {
    const certificate = new ZoneCertificateEntity({ zone, ...props });

    expect([certificate.state, certificate.isAttested]).toEqual([state, attested]);
  });

  it.each(["files", "reached", "rules", "packages", "settings"] as const)("names %s when that is what moved", (part) => {
    expect(new ZoneCertificateEntity({ zone, attested: proved([part], "c01") }).reading(2)).toMatchObject({ state: "stale", moved: [part], commit: "c01", phase: 2, ran: false, passed: [] });
  });

  it("says what the run left and not what a commit said, once it ran", () => {
    const after = new ZoneCertificateEntity({ zone, attested: proved(["files"], "c01") }).after(passes);

    expect(after.reading()).toMatchObject({ state: "current", moved: [], ran: true, passed: passes.passed });
    expect(after.commit).toBeUndefined();
  });
});
