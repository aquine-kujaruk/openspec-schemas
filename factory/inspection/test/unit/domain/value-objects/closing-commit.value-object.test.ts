import { describe, expect, it } from "vitest";
import type { ClosingCommitParams } from "../../../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../../../domain/value-objects/closing-commit.value-object.ts";

const billing = { product: "api", module: "billing", name: "app-domain" };
const whole = { name: "whole" };

const test = (title: string) => ({ file: "src/billing/pay.test.ts", group: "Invoices › paid", title });

const props: ClosingCommitParams = {
  closes: { change: "add-orders", phase: 1, title: "Orders are listed" },
  attests: [
    { subject: billing, passed: [{ check: "rules", count: 4 }, { check: "acceptance", count: 2, tests: [test("the second"), test("the first")] }] },
    { subject: whole, passed: [{ check: "rules", count: 5 }] },
  ],
  rules: "9.0.0", node: "22", tree: "9c1f",
};

const readBack = (message: string, tree = "9c1f") => ClosingCommitValueObject.read({ id: "c01", tree, message });

describe("a closing commit", () => {
  const message = new ClosingCommitValueObject(props).messageOver(3);

  it("says the phase it closes, each test that passed in order and what it attests", () => {
    expect(message).toBe([
      "feat(add-orders): phase 1, Orders are listed", "",
      "passed acceptance src/billing/pay.test.ts › Invoices › paid › the first", "passed acceptance src/billing/pay.test.ts › Invoices › paid › the second", "",
      "Factory-Stage: add-orders 1", "Factory-Attests: api app-domain billing rules=4 acceptance=2", "Factory-Attests: - whole - rules=5",
      "Factory-Rules: 9.0.0", "Factory-Node: 22", "Factory-Tree: 9c1f", "",
    ].join("\n"));
  });

  it("releases nothing when it holds no file", () => {
    const empty = new ClosingCommitValueObject(props).messageOver(0);

    expect(empty.split("\n")[0]).toBe("chore(add-orders): phase 1, Orders are listed");
    expect(readBack(empty)?.closes).toEqual(props.closes);
  });

  it("is read back as it was written, each subject with its own tests", () => {
    const read = readBack(message);

    expect(read?.closes).toEqual(props.closes);
    expect(read?.passedOf(whole)).toEqual([{ check: "rules", count: 5 }]);
    expect(read?.passedOf(billing)?.[1]?.tests?.map(({ title }) => title.split(" › ").at(-1))).toEqual(["the first", "the second"]);
    expect(read?.passedOf({ name: "adapters" })).toBeUndefined();
  });

  it("attests nothing on another tree, though it still closed its phase", () => {
    expect(readBack(message, "a001")).toBeUndefined();
    expect(ClosingCommitValueObject.closedBy(message)).toEqual(props.closes);
  });

  it("may only attest", () => {
    const { closes: _closes, ...attesting } = props;
    const only = new ClosingCommitValueObject(attesting).messageOver(0);

    expect(only.split("\n")[0]).toBe("chore(certificates): attest 2 parts that passed again");
    expect(readBack(only)?.closes).toBeUndefined();
    expect(readBack(only)?.attests).toHaveLength(2);
  });

  it("attests a checkpoint on two readings named by their id, and names no zone", () => {
    const checkpoint = { change: "add-orders", name: "code-follows-plan", reads: { plan: "a1b2", specs: "c3d4" } };
    const message = new ClosingCommitValueObject({ ...props, closes: undefined, attests: [], checkpoint }).messageOver(0);

    expect(message).toBe([
      "chore(add-orders): checkpoint code-follows-plan passed", "",
      "Factory-Checkpoint: add-orders code-follows-plan", "Factory-Reads: plan=a1b2", "Factory-Reads: specs=c3d4",
      "Factory-Rules: 9.0.0", "Factory-Node: 22", "Factory-Tree: 9c1f", "",
    ].join("\n"));

    expect(readBack(message)).toMatchObject({ checkpoint, attests: [] });
    expect(readBack(message)?.closes).toBeUndefined();
  });

  it("is not a commit that names a trailer in its text and not at its end", () => {
    expect(readBack("docs: explain\n\nFactory-Tree: 9c1f\n\nThat line is an example.\n")).toBeUndefined();
  });
});
