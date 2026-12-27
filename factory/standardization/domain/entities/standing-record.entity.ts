import { tagOf, type BlockParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { OriginValueObject } from "../value-objects/origin.value-object.ts";
import { StandingRecordSchema, type StandingRecordParams } from "../schemas/standing-record.schema.ts";

type Kind = "Decision" | "Procedure";

export class StandingRecordEntity {
  readonly slug!: string;
  readonly text!: string;

  constructor(props: StandingRecordParams) {
    validateSchema(this, StandingRecordSchema, props);
  }

  static from(kind: Kind, block: BlockParams, origin: OriginValueObject): StandingRecordEntity {
    const heading = StandingRecordEntity.heading(kind, block);

    const tags = (kind === "Procedure" ? ["env", "probed", "keys", "by"] : ["applies", "enforced", "by"])
      .flatMap((name) => {
        const tag = tagOf(block, name);

        return tag?.value ? [`@${name}:${tag.value}`] : [];
      });

    const body = kind === "Procedure" ? [block.body.trim()] : StandingRecordEntity.ruleText(block.body);

    return new StandingRecordEntity({ slug: block.slug, text: [heading, origin.tagLine(tags), ...body].join("\n\n") });
  }

  renamed(kind: Kind, block: BlockParams, origin: OriginValueObject): StandingRecordEntity {
    const [, tags, ...rest] = this.text.split("\n\n");
    const text = [StandingRecordEntity.heading(kind, block), origin.replacedIn(tags!), ...rest].join("\n\n");

    return new StandingRecordEntity({ slug: block.slug, text });
  }

  private static heading(kind: Kind, { slug, title }: BlockParams): string {
    return `### ${kind}: ${slug}${title ? ` · ${title}` : ""}`;
  }

  private static ruleText(body: string): string[] {
    const statement = body.split(/^\*\*[A-Z][a-z]+\*\*/m)[0]!.trim();
    const why = /^\*\*Why\*\*\s*([\s\S]*?)(?=^\*\*[A-Z][a-z]+\*\*|(?![\s\S]))/m.exec(body)?.[1]?.trim();

    return why ? [statement, `**Why** ${why}`] : [statement];
  }
}
