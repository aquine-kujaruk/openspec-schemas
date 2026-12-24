import { describe, expect, it } from "vitest";
import { HandoffValueObject } from "../../../../../factory/floor/domain/value-objects/handoff.value-object.ts";
import type { HandoffParams } from "../../../../../factory/floor/domain/schemas/handoff.schema.ts";

const COMMAND = { command: "remote {change}; log {change}" };
const NOT_READY = { ready: false, findings: [{ rule: "work-order-not-ready", message: "not approved" }] };

const handoffOf = (props: Partial<HandoffParams> = {}) => new HandoffValueObject({
  name: "add-orders", verdict: { ready: true, findings: [] }, published: true, runner: "session",
  approvedCheckout: "/project", sessionCheckout: "/project", ...props,
});

describe("the refusal of a handoff", () => {
  it("says only why a change cannot be validated", () => {
    const verdict = { ready: false, findings: [...NOT_READY.findings, { rule: "not-validatable", message: "add-orders has no plan" }] };

    expect(handoffOf({ verdict, published: false }).refusal).toEqual(["add-orders has no plan"]);
  });

  it("lists the findings of a change that is not ready before looking at its publication", () => {
    expect(handoffOf({ verdict: NOT_READY, published: false }).refusal).toEqual([
      "add-orders is not ready to hand off:", "- [work-order-not-ready] not approved",
    ]);
  });

  it("asks to publish an unpublished change before looking at the checkout", () => {
    expect(handoffOf({ published: false, sessionCheckout: "/elsewhere" }).refusal).toEqual([
      "add-orders has changes GitHub lacks: run `pnpm exec factory artifact publish add-orders` before handing it off.",
    ]);
  });

  it("binds a session in another checkout to the approved one, and leaves a command alone", () => {
    expect(handoffOf({ sessionCheckout: "/elsewhere" }).refusal).toEqual([
      "Approved checkout: /project", "Bind the implementation to /project before editing add-orders.",
    ]);
    expect(handoffOf({ sessionCheckout: "/elsewhere", runner: COMMAND }).refusal).toBeNull();
  });
});

describe("who builds the work order handed off", () => {
  it("is the session when the project names no command", () => {
    const handoff = handoffOf();

    expect(handoff.refusal).toBeNull();
    expect(handoff.command).toBeNull();
  });

  it("is the runner, whose command names the change everywhere it asks for it", () => {
    const handoff = handoffOf({ runner: COMMAND });

    expect(handoff.refusal).toBeNull();
    expect(handoff.command).toBe("remote add-orders; log add-orders");
  });
});
