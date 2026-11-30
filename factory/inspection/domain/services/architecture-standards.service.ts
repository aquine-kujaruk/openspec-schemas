import typescript from "typescript";
type FileInfo = { path: string; name: string; content: string };
import { dirname, posix } from "node:path";
import type { Rule, RuleContext } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { ClassDeclParams, ImportParams, ParamParams } from "../schemas/source-shape.schema.ts";


const ROLELESS_CLASS = /(Service|Helper|Utils?|Manager|Common)(?=[A-Z]|$)/;

const ROLELESS_FILE =
  /(^|[-.])(service|helper|utils?|manager|common)(?=[-.]|$)/;

export class ArchitectureStandardsService {

  static has(pattern: RegExp) {
    return (file: FileInfo) => pattern.test(file.content);
  }

  static not(pattern: RegExp) {
    return (file: FileInfo) => !pattern.test(file.content);
  }

  static pascal(kebab: string): string {
    return kebab.replace(/(^|-)([a-z0-9])/g, (_match, _separator, character: string) => character.toUpperCase());
  }

  private static skipString(text: string, i: number): number {
    const quote = text[i]!;

    for (i++; i < text.length && text[i] !== quote; i++)
      if (text[i] === "\\") i++;

    return i;
  }

  private static isQuote(character: string) {
    return character === '"' || character === "'" || character === "`";
  }

  private static closing(text: string, open: number): number {
    const pairs: Record<string, string> = {
      "(": ")",
      "{": "}",
      "[": "]",
      "<": ">",
    };

    const stack: string[] = [pairs[text[open]!]!];

    for (let i = open + 1; i < text.length; i++) {
      const character = text[i]!;

      if (ArchitectureStandardsService.isQuote(character)) i = ArchitectureStandardsService.skipString(text, i);
      else if (character === "/" && text[i + 1] === "/") i = text.indexOf("\n", i);
      else if (character === "/" && text[i + 1] === "*") i = text.indexOf("*/", i) + 1;
      else if (character in pairs) stack.push(pairs[character]!);
      else if (character === stack.at(-1)) {
        stack.pop();
        if (!stack.length) return i;
      }

      if (i < 0) return -1;
    }

    return -1;
  }

  private static topLevelSplit(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;

    for (let i = 0; i < text.length; i++) {
      const character = text[i]!;

      if (ArchitectureStandardsService.isQuote(character)) i = ArchitectureStandardsService.skipString(text, i);
      else if ("({[<".includes(character)) depth++;
      else if (")}]>".includes(character)) depth--;
      else if (character === "," && depth === 0) {
        parts.push(text.slice(start, i));
        start = i + 1;
      }
    }

    parts.push(text.slice(start));

    return parts.map((part) => part.trim()).filter(Boolean);
  }

  static constructorParams(content: string): ParamParams[][] {
    const all: ParamParams[][] = [];

    for (const match of content.matchAll(/\bconstructor\s*\(/g)) {
      const open = match.index + match[0].length - 1;
      const close = ArchitectureStandardsService.closing(content, open);
      if (close < 0) continue;

      all.push(
        ArchitectureStandardsService.topLevelSplit(content.slice(open + 1, close)).map((part) => {
          const bare = part.replace(
            /^(?:(?:public|private|protected|readonly|override)\s+)*/,
            "",
          );

          const name = /^(\w+)/.exec(bare)?.[1] ?? "";
          const typed = /^\w+\s*\??\s*:\s*([\s\S]+)$/.exec(bare)?.[1];

          const type =
            typed && ArchitectureStandardsService.topLevelSplit(typed.replace(/\s*=[\s\S]*$/, ""))[0]?.trim();

          return { name, type };
        }),
      );
    }

    return all;
  }

  static constructorBody(content: string): string | undefined {
    const match = /\bconstructor\s*\(/.exec(content);
    if (!match) return undefined;
    const params = ArchitectureStandardsService.closing(content, match.index + match[0].length - 1);
    const open = content.indexOf("{", params);
    const close = ArchitectureStandardsService.closing(content, open);

    return params < 0 || open < 0 || close < 0
      ? undefined
      : content.slice(open + 1, close);
  }

  static throws(
    content: string,
  ): Array<{ name: string; args: string }> {
    return [...content.matchAll(/\bthrow\s+new\s+(\w+)\s*\(/g)].map((match) => {
      const open = match.index + match[0].length - 1;
      const close = ArchitectureStandardsService.closing(content, open);

      return {
        name: match[1]!,
        args: close < 0 ? "" : content.slice(open + 1, close),
      };
    });
  }

  static importsOf(file: Pick<FileInfo, "path" | "content">): ImportParams[] {
    return [
      ...file.content.matchAll(
        /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g,
      ),
    ].map(([, names, specifier]) => ({
      names: names!
        .split(",")
        .map((name) =>
          name
            .trim()
            .replace(/^type\s+/, "")
            .split(/\s+as\s+/)
            .pop()!
            .trim(),
        )
        .filter(Boolean),
      specifier: specifier!,
      resolved: specifier!.startsWith(".")
        ? posix.normalize(posix.join(dirname(file.path), specifier!))
        : specifier!,
    }));
  }

  static codeOnly(content: string): string {
    return content
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/\/\/[^\n]*/g, " ")
      .replace(/`(?:\\[\s\S]|[^`\\])*`/g, '""')
      .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
      .replace(/'(?:\\.|[^'\\\n])*'/g, '""');
  }

  static classesOf(content: string): ClassDeclParams[] {
    return [
      ...content.matchAll(
        /^[ \t]*(export\s+)?(?:default\s+)?(abstract\s+)?class\s+(\w+)([^{]*)\{/gm,
      ),
    ].map(([, exported, abstract, name, rest]) => {
      let header = rest!;
      while (/<[^<>]*>/.test(header)) header = header.replace(/<[^<>]*>/g, "");

      return {
        name: name!,
        exported: !!exported,
        abstract: !!abstract,
        extends: /\bextends\s+(\w+)/.exec(header)?.[1],
        implements: (/\bimplements\s+([\w\s,.]+)$/.exec(header.trim())?.[1] ?? "")
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean),
      };
    });
  }

  static vocabularyRules(
      id: string,
      layer: string,
      modules: string,
      vocabulary: Record<string, string>,
    ) {
    return (context: RuleContext): Rule[] => {
      const folders = Object.keys(vocabulary);

      return [
        {
          id,
          title: `${layer} only contains ${folders.join("|")}`,
          check: () =>
            context
              .files()
              .inFolder(`${modules}/${layer}/**`)
              .should()
              .beInPath(new RegExp(`/${layer}/(${folders.join("|")})/`))
              .check(context.opts),
        },
        ...Object.entries(vocabulary)
          .filter(([, suffix]) => suffix)
          .map(([folder, suffix]) => ({
            id,
            title: `${layer}/${folder}: files *.${suffix}`,
            check: () =>
              context
                .files()
                .inFolder(`${modules}/${layer}/${folder}/**`)
                .should()
                .haveName(new RegExp(`\\.${suffix.replace(".", "\\.")}$`))
                .check(context.opts),
          })),
      ];
    };
  }

  private static outside(skip: string | undefined, check: (file: FileInfo) => boolean) {
    return (file: FileInfo): boolean =>
      (skip !== undefined && file.path.includes(`/${skip}/`)) || check(file);
  }

  static namesTheRoleRule(folder: string, modules: string, skip?: string) {
    return (context: RuleContext): Rule => ({
      id: "infrastructure-names-the-role",
      title: `no exported class and no file of ${folder} is named Service, Helper, Util, Utils, Manager or Common`,
      check: () =>
        context
          .files()
          .inFolder(`${modules}/${folder}/**`)
          .should()
          .adhereTo(
            ArchitectureStandardsService.outside(
              skip,
              (file) =>
                !ROLELESS_FILE.test(file.name) &&
                ArchitectureStandardsService.classesOf(file.content)
                  .filter((character) => character.exported)
                  .every((character) => !ROLELESS_CLASS.test(character.name)),
            ),
            "[infrastructure-names-the-role] name the object by what it does (Paginator, Retrier) in the folder the configuration declares for its role",
          )
          .check(context.opts),
    });
  }

  static throwsDomainExceptionsRule(folder: string, modules: string, skip?: string) {
    return (context: RuleContext): Rule => ({
      id: "infrastructure-throws-domain-exceptions",
      title: `every \`throw new X(\` in ${folder} constructs an exception of its own module (or ValidationException from shared) and passes \`cause\``,
      check: () =>
        context
          .files()
          .inFolder(`${modules}/${folder}/**`)
          .should()
          .adhereTo(
            ArchitectureStandardsService.outside(skip, (file) => {
              const root = modules.replace(/\/\*$/, "");
              const module = file.path.slice(root.length + 1).split("/")[0];

              const own = new RegExp(
                `^${root}/${module}/domain/exceptions/[\\w-]+\\.exceptions(?:\\.[jt]s)?$`,
              );

              const shared = new RegExp(
                `^${root}/shared/domain/exceptions/[\\w-]+\\.exceptions(?:\\.[jt]s)?$`,
              );

              const domainExceptions = new Set(
                ArchitectureStandardsService.importsOf(file).flatMap((i) =>
                  own.test(i.resolved)
                    ? i.names
                    : shared.test(i.resolved)
                      ? i.names.filter((name) => name === "ValidationException")
                      : [],
                ),
              );

              return ArchitectureStandardsService.throws(file.content).every(
                (thrown) => domainExceptions.has(thrown.name) && /\bcause\b/.test(thrown.args),
              );
            }),
            "[infrastructure-throws-domain-exceptions] throw an exception of this module's family (imported from its domain/exceptions; from shared only ValidationException) with the caught error as `cause`",
          )
          .check(context.opts),
    });
  }

  static glued(content: string, path = "source.ts"): number[] {
    const source = typescript.createSourceFile(path, content, typescript.ScriptTarget.Latest, true);
    const lines = new Set<number>();
    const blankLine = /(?:\r\n|\n|\r(?!\n))[^\S\r\n]*(?:\r\n|\n|\r)/;
    const lineAt = (position: number) => source.getLineAndCharacterOfPosition(position).line;

    const visit = (node: typescript.Node): void => {
      if (typescript.isSourceFile(node) || typescript.isBlock(node) || typescript.isModuleBlock(node) ||
          typescript.isCaseClause(node) || typescript.isDefaultClause(node)) {
        for (let i = 1; i < node.statements.length; i++) {
          const previous = node.statements[i - 1]!;
          const statement = node.statements[i]!;
          const start = statement.getStart(source);
          const line = lineAt(start);

          const needsSpace = lineAt(previous.getStart(source)) !== lineAt(previous.end - 1)
            || line !== lineAt(statement.end - 1)
            || typescript.isReturnStatement(statement) || typescript.isThrowStatement(statement);

          if (needsSpace && !blankLine.test(content.slice(previous.end, start))) {
            lines.add(line + 1);
          }
        }
      }

      if (typescript.isClassLike(node)) {
        const members = node.members.filter((member) => !typescript.isSemicolonClassElement(member));

        for (let i = 1; i < members.length; i++) {
          const previous = members[i - 1]!;
          const member = members[i]!;
          const start = member.getStart(source);

          if (typescript.isPropertyDeclaration(previous) && typescript.isPropertyDeclaration(member)) continue;

          if (!blankLine.test(content.slice(previous.end, start))) lines.add(lineAt(start) + 1);
        }
      }

      typescript.forEachChild(node, visit);
    };

    visit(source);

    return [...lines].sort((first, second) => first - second);
  }
}
