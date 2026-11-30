import { AstNameResponseSchema, AstBodyResponseSchema } from "../adapter-interfaces/typescript.adapter-interface.ts";
import typescript from "typescript";
import type { TypeScriptAdapterInterface } from "../adapter-interfaces/typescript.adapter-interface.ts";

type AuditSource = Parameters<TypeScriptAdapterInterface["outlineSource"]>[0];
type AuditSpan = ReturnType<TypeScriptAdapterInterface["outlineSource"]>[number];

type Span = { firstLine: number; lastLine: number; label: string };

type Parsed = { sourceFile: typescript.SourceFile; lines: number };

const parse = (path: string, source: string): Parsed => ({
  sourceFile: typescript.createSourceFile(
    path,
    source,
    typescript.ScriptTarget.Latest,
    true,
    path.endsWith(".tsx") ? typescript.ScriptKind.TSX : typescript.ScriptKind.TS,
  ),
  lines: source.split("\n").length,
});

const line = (sourceFile: typescript.SourceFile, pos: number) =>
  sourceFile.getLineAndCharacterOfPosition(pos).line + 1;

const spanOf = (sourceFile: typescript.SourceFile, node: typescript.Node, label: string): Span => ({
  firstLine: line(sourceFile, node.getStart(sourceFile)),
  lastLine: line(sourceFile, node.getEnd()),
  label,
});

const nameOf = (node: typescript.Node): string => {
  const { name: named } = AstNameResponseSchema.parse(node);

  return named &&
    (typescript.isIdentifier(named) || typescript.isStringLiteral(named) || typescript.isPrivateIdentifier(named))
    ? named.text
    : "";
};

const kindOf = (node: typescript.Node): string => {
  if (typescript.isClassDeclaration(node)) return "class";
  if (typescript.isInterfaceDeclaration(node)) return "interface";
  if (typescript.isFunctionDeclaration(node)) return "function";
  if (typescript.isTypeAliasDeclaration(node)) return "type";
  if (typescript.isEnumDeclaration(node)) return "enum";
  if (typescript.isVariableStatement(node)) return "const";
  if (typescript.isMethodDeclaration(node)) return "method";
  if (typescript.isConstructorDeclaration(node)) return "constructor";
  if (typescript.isGetAccessor(node) || typescript.isSetAccessor(node)) return "accessor";
  if (typescript.isPropertyDeclaration(node)) return "property";

  if (typescript.isPropertySignature(node) || typescript.isMethodSignature(node))
    return "member";

  if (typescript.isImportDeclaration(node)) return "import";

  if (typescript.isExportDeclaration(node) || typescript.isExportAssignment(node))
    return "export";

  return "statement";
};

const labelOf = (node: typescript.Node, owner?: string): string => {
  const kind = kindOf(node);

  const name = typescript.isVariableStatement(node)
    ? node.declarationList.declarations.map(nameOf).filter(Boolean).join(", ")
    : nameOf(node);

  const qualified =
    kind === "constructor"
      ? (owner ?? "")
      : owner && name
        ? `${owner}.${name}`
        : name;

  return qualified ? `${kind} ${qualified}` : kind;
};

const unitsOf = ({ sourceFile: sourceFile }: Parsed): Array<Span & { node: typescript.Node }> =>
  sourceFile.statements
    .filter((statement) => !typescript.isImportDeclaration(statement))
    .map((statement) => ({ ...spanOf(sourceFile, statement, labelOf(statement)), node: statement }));

const bodyOf = (node: typescript.Node): typescript.Block | undefined => {
  const { body } = AstBodyResponseSchema.parse(node);

  return body && typescript.isBlock(body) ? body : undefined;
};

const functionBody = (node: typescript.Node): typescript.Block | undefined => {
  if (typescript.isFunctionLike(node)) return bodyOf(node);

  if (typescript.isVariableStatement(node)) {
    const inits = node.declarationList.declarations.flatMap((declaration) =>
      declaration.initializer ? [declaration.initializer] : [],
    );

    const initializer = inits.find(
      (i) => typescript.isArrowFunction(i) || typescript.isFunctionExpression(i),
    );

    return initializer && bodyOf(initializer);
  }

  return undefined;
};

const statementsWithin = (node: typescript.Node): typescript.Node[] => {
  const out: typescript.Node[] = [];

  const visit = (named: typescript.Node) => {
    if (typescript.isBlock(named) || typescript.isModuleBlock(named)) out.push(...named.statements);
    else if (typescript.isCaseBlock(named))
      named.clauses.forEach((clause) => out.push(...clause.statements));
    else if (typescript.isSourceFile(named) || named === node) named.forEachChild(visit);
    else if (
      typescript.isIfStatement(named) ||
      typescript.isIterationStatement(named, false) ||
      typescript.isTryStatement(named)
    )
      out.push(named);
    else if (typescript.isCatchClause(named) || typescript.isCaseClause(named) || typescript.isDefaultClause(named))
      named.forEachChild(visit);
    else if (typescript.isStatement(named)) out.push(named);
  };

  node.forEachChild(visit);

  return out;
};

const partsOf = (
  { sourceFile: sourceFile }: Parsed,
  unit: { node: typescript.Node; label: string },
): Array<Span & { node: typescript.Node }> => {
  const { node } = unit;
  const owner = nameOf(node);

  if (typescript.isClassDeclaration(node) || typescript.isClassExpression(node)) {
    const members = node.members.map((member) => ({
      ...spanOf(sourceFile, member, labelOf(member, owner)),
      node: member,
    }));

    if (!members.length) return [];

    const header: Span & { node: typescript.Node } = {
      firstLine: line(sourceFile, node.getStart(sourceFile)),
      lastLine: Math.max(line(sourceFile, node.getStart(sourceFile)), members[0].firstLine - 1),
      label: `header of class ${owner}`,
      node,
    };

    return [header, ...members];
  }

  if (
    typescript.isInterfaceDeclaration(node) ||
    typescript.isEnumDeclaration(node) ||
    typescript.isTypeLiteralNode(node)
  )
    return node.members.map((member) => ({
      ...spanOf(sourceFile, member, labelOf(member, owner)),
      node: member,
    }));

  const body = functionBody(node);
  const statements = body ? [...body.statements] : statementsWithin(node);

  return statements.map((statement) => ({ ...spanOf(sourceFile, statement, labelOf(statement)), node: statement }));
};

export class TypeScriptAdapter implements TypeScriptAdapterInterface {
  outlineSource({ path, content }: AuditSource): AuditSpan[] {
    const source = parse(path, content);

    const outline = (span: Span & { node: typescript.Node }): AuditSpan => ({
      firstLine: span.firstLine,
      lastLine: span.lastLine,
      label: span.label,
      parts: partsOf(source, span)
        .filter((part) =>
          part.firstLine >= span.firstLine && part.lastLine <= span.lastLine &&
          (part.firstLine !== span.firstLine || part.lastLine !== span.lastLine))
        .map(outline),
    });

    return unitsOf(source).map(outline);
  }
}
