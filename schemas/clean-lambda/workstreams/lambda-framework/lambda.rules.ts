import type { Layer, Options } from "factory/sdk";
import ts from "typescript";

const parse = (file: { path: string; content: string }) => ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true);
const exported = (node: ts.Node): boolean => Boolean(ts.canHaveModifiers(node) && ts.getModifiers(node)?.some((item) => item.kind === ts.SyntaxKind.ExportKeyword) &&
  !ts.getModifiers(node)?.some((item) => item.kind === ts.SyntaxKind.DefaultKeyword));

function exportsHandler(file: { path: string; content: string }) {
  return parse(file).statements.some((entry) => exported(entry) && (
    ts.isFunctionDeclaration(entry) && entry.name?.text === "handler" && entry.parameters.length === 1 ||
    ts.isVariableStatement(entry) && entry.declarationList.declarations.some(({ name, initializer }) =>
      ts.isIdentifier(name) && name.text === "handler" && initializer &&
      (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) && initializer.parameters.length === 1)
  ));
}

function declaresSources(file: { path: string; content: string }): boolean {
  const valid = (item: ts.Node): boolean => {
    if (ts.isPropertyAssignment(item) && (ts.isIdentifier(item.name) || ts.isStringLiteral(item.name)) && item.name.text === "source") {
      if (!ts.isObjectLiteralExpression(item.initializer)) return false;
      const properties = new Map(item.initializer.properties.filter(ts.isPropertyAssignment)
        .flatMap(({ name, initializer }) => ts.isIdentifier(name) || ts.isStringLiteral(name) ? [[name.text, initializer] as const] : []));
      const kind = properties.get("kind");
      if (!kind || !ts.isStringLiteral(kind)) return false;
      if (kind.text === "api-gateway") {
        const path = properties.get("path");
        const method = properties.get("httpMethod");

        return Boolean(path && ts.isStringLiteral(path) && path.text.startsWith("/") && method && ts.isStringLiteral(method) && /^[A-Z]+$/.test(method.text));
      }
      const event = properties.get("event");

      return kind.text === "domain-event" && Boolean(event && (ts.isIdentifier(event) || ts.isPropertyAccessExpression(event)));
    }

    return ts.forEachChild(item, (child) => valid(child) ? undefined : true) !== true;
  };

  return valid(parse(file));
}

export const lambda = (options: Options): Layer => ({
  name: "lambda",
  archunit: (ctx) => [
    {
      id: "lambda-handler-exports-handler",
      title: "a Lambda handler exports the function AWS invokes",
      check: () => ctx.files().inFolder(`${options.modules}/framework/handlers/**`).should().adhereTo(
        (file) => !file.path.endsWith(".handler.ts") || exportsHandler(file),
        "[lambda-handler-exports-handler] export a named handler(event)",
      ).check(ctx.opts),
    },
    {
      id: "lambda-routes-know-their-source",
      title: "a Lambda route describes an API Gateway route or a domain event",
      check: () => ctx.files().inFolder(`${options.modules}/framework/handlers/**`).should().adhereTo(
        (file) => !file.path.endsWith(".routes.ts") || declaresSources(file),
        "[lambda-routes-know-their-source] declare a path and HTTP method, or the domain event class",
      ).check(ctx.opts),
    },
  ],
});
