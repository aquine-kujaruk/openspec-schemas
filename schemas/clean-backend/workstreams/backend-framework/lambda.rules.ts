import type { Layer, Options } from "factory/sdk";
import ts from "typescript";
import { handlerTransport, routeSources, selectedTransports } from "../../../shared/frameworks/backend/transports.ts";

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

function declaresSources(file: { path: string; content: string }, onlyLambda: boolean): boolean {
  return routeSources(parse(file)).every((source) => {
    if (!source) return !onlyLambda;
    const kind = source.get("kind");
    if (!kind || !ts.isStringLiteral(kind)) return !onlyLambda;

    if (kind.text === "api-gateway") {
      const path = source.get("path");
      const method = source.get("httpMethod");

      return Boolean(path && ts.isStringLiteral(path) && path.text.startsWith("/") && method && ts.isStringLiteral(method) && /^[A-Z]+$/.test(method.text));
    }

    if (kind.text !== "domain-event") return !onlyLambda;
    const event = source.get("event");

    return Boolean(event && (ts.isIdentifier(event) || ts.isPropertyAccessExpression(event)));
  });
}

export const lambda = (options: Options): Layer => {
  const transports = selectedTransports(options);
  const onlyLambda = transports.length === 1 && transports[0] === "lambda";
  const active = transports.includes("lambda");

  return {
    name: "lambda",
    archunit: (ctx) => [
      {
        id: "lambda-handler-exports-handler",
        title: "a Lambda handler exports the function AWS invokes",
        check: () => active ? ctx.files().inFolder(`${options.modules}/framework/handlers/**`).should().adhereTo(
          (file) => handlerTransport(file.path, transports) !== "lambda" || exportsHandler(file),
          "[lambda-handler-exports-handler] export a named handler(event)",
        ).check(ctx.opts) : Promise.resolve([]),
      },
      {
        id: "lambda-routes-know-their-source",
        title: "a Lambda route describes an API Gateway route or a domain event",
        check: () => active ? ctx.files().inFolder(`${options.modules}/framework/handlers/**`).should().adhereTo(
          (file) => !file.path.endsWith(".routes.ts") || declaresSources(file, onlyLambda),
          "[lambda-routes-know-their-source] declare a path and HTTP method, or the domain event class",
        ).check(ctx.opts) : Promise.resolve([]),
      },
    ],
  };
};
