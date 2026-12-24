import { existsSync, globSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { moduleRoots } from "factory/sdk";
import type { Layer, Options } from "factory/sdk";
import ts from "typescript";
import { handlerTransport, routeSources, selectedTransports, transportOf } from "./transports.ts";

const parse = (file: { path: string; content: string }) => ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true);
const exported = (node: ts.Node): boolean => Boolean(ts.canHaveModifiers(node) && ts.getModifiers(node)?.some((item) => item.kind === ts.SyntaxKind.ExportKeyword));
const nameOf = (name: ts.PropertyName): string | undefined => ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined;
const any = (node: ts.Node, matches: (item: ts.Node) => boolean): boolean => matches(node) || ts.forEachChild(node, (item) => any(item, matches) ? true : undefined) === true;

function entersThroughRouter(file: { path: string; content: string }): boolean {
  const source = parse(file);
  const imported = source.statements.filter(ts.isImportDeclaration).flatMap(({ moduleSpecifier }) =>
    ts.isStringLiteral(moduleSpecifier) ? [moduleSpecifier.text] : []);

  return imported.some((name) => /\/shared\/framework\/router(?:\/|\.|$)/.test(name)) &&
    imported.some((name) => /\.routes(?:\.(?:[cm]?[jt]s))?$/.test(name)) &&
    !imported.some((name) => /\/(?:application|domain|infrastructure)\//.test(name)) &&
    any(source, (item) => ts.isCallExpression(item) && ts.isPropertyAccessExpression(item.expression) && item.expression.name.text === "route");
}

function typedRoute(node: ts.Expression): boolean {
  if (!ts.isObjectLiteralExpression(node)) return false;
  const properties = node.properties.filter(ts.isPropertyAssignment);
  const controller = node.properties.filter(ts.isShorthandPropertyAssignment).find(({ name }) => name.text === "controller");
  const target = properties.find(({ name }) => nameOf(name) === "controller")?.initializer ?? controller?.name;
  const method = properties.find(({ name }) => nameOf(name) === "method")?.initializer;

  return properties.some(({ name }) => nameOf(name) === "source") && target !== undefined && ts.isIdentifier(target) &&
    method !== undefined && ts.isPropertyAccessExpression(method) && method.name.text === "name" &&
    ts.isPropertyAccessExpression(method.expression) && ts.isIdentifier(method.expression.expression) && method.expression.expression.text === target.text;
}

function exportsRoutes(file: { path: string; content: string }): boolean {
  return parse(file).statements.some((declaration) => ts.isVariableStatement(declaration) && exported(declaration) &&
    declaration.declarationList.declarations.some((value) => {
      const initializer = value.initializer;
      const expression = initializer && ts.isArrowFunction(initializer) && !ts.isBlock(initializer.body)
        ? initializer.body
        : initializer;
      if (!expression) return false;
      const type = ts.isSatisfiesExpression(expression) ? expression.type : value.type;
      const routes = ts.isSatisfiesExpression(expression) ? expression.expression : expression;

      return type !== undefined && /\bRoute\b/.test(type.getText()) && ts.isArrayLiteralExpression(routes) && routes.elements.every(typedRoute);
    }));
}

function staticControllers(file: { path: string; content: string }): boolean {
  return parse(file).statements.filter(ts.isClassDeclaration).filter((cls) => cls.name?.text.endsWith("Controller")).every((cls) => {
    const extendsBase = cls.heritageClauses?.some((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword &&
      clause.types.some(({ expression }) => ts.isIdentifier(expression) && expression.text === "BaseController"));
    const methods = cls.members.filter(ts.isMethodDeclaration).filter((method) => !ts.isPrivateIdentifier(method.name) &&
      !method.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword || modifier.kind === ts.SyntaxKind.ProtectedKeyword));

    return Boolean(extendsBase) && methods.every((method) => method.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword));
  });
}

/** A file that maps a failure kind to an exit code or a status: a kind's literal and a number on one line. */
const FAILURE_TO_CODE = /["'](?:refused|invalid|broken)["'][^\n]*?(?:[:?]|=>|return)\s*\d|\b(?:refused|invalid|broken)\s*:\s*\d/;
function mapsErrorFlag(file: { path: string; content: string }): boolean {
  return any(parse(file), (item) =>
    ts.isPropertyAssignment(item) && nameOf(item.name) === "isError" ||
    ts.isBinaryExpression(item) && item.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isPropertyAccessExpression(item.left) && item.left.name.text === "isError");
}

function exportsHttpApp(file: { path: string; content: string }): boolean {
  const source = parse(file);
  const serverPackage = (specifier: ts.Node | undefined) =>
    specifier !== undefined && ts.isStringLiteralLike(specifier) && /^@hono\/node-server(?:\/|$)/.test(specifier.text);
  const startsServer = any(source, (item) =>
    (ts.isImportDeclaration(item) || ts.isExportDeclaration(item)) && serverPackage(item.moduleSpecifier) ||
    ts.isCallExpression(item) && (
      item.expression.kind === ts.SyntaxKind.ImportKeyword ||
      ts.isIdentifier(item.expression) && item.expression.text === "require"
    ) && serverPackage(item.arguments[0]));

  const exportsApp = source.statements.some((statement) => {
    if (ts.isVariableStatement(statement) && exported(statement))
      return statement.declarationList.declarations.some(({ name }) => ts.isIdentifier(name) && name.text === "app");

    return ts.isExportDeclaration(statement) && !statement.isTypeOnly && statement.exportClause !== undefined &&
      ts.isNamedExports(statement.exportClause) && statement.exportClause.elements.some(({ name, isTypeOnly }) => !isTypeOnly && name.text === "app");
  });

  return exportsApp && !startsServer;
}

/** Where each relative import of a file leads, from the project's root: a package is not the product's source and is left out. */
function relativeImports(file: { path: string; content: string }): string[] {
  const named: string[] = [];
  const visit = (node: ts.Node): void => {
    const specifier = ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
      ? node.moduleSpecifier
      : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression) && node.expression.text === "require")
        ? node.arguments[0]
        : undefined;
    if (specifier !== undefined && ts.isStringLiteralLike(specifier) && specifier.text.startsWith(".")) named.push(specifier.text);
    ts.forEachChild(node, visit);
  };
  visit(parse(file));

  return named.map((name) => posix.join(dirname(file.path).replaceAll("\\", "/"), name));
}

export const handlers = (options: Options, allowEmptyLine = false): Layer => {
  const roots = moduleRoots.of(options);
  const endToEnd = options.e2e.includes("{module}") ? roots.testPattern("e2e") : options.e2e + "/**";
  const insideEndToEnd = new RegExp(roots.testPath("e2e", ".+"));
  const transports = selectedTransports(options);
  const root = options.modules.replace(/\/\*$/, "");
  const router = join(root, "shared/framework/router");
  const translators = transports.map((transport) => join(router, transport + ".ts"));
  const entries = `${options.modules}/framework/handlers/**`;

  return {
    name: "handlers",
    fallow: { zones: [{ name: "handlers", patterns: [entries] }], boundaries: [], forbiddenCalls: [] },
    archunit: (ctx) => [
      {
        id: "handler-enters-one-transport",
        title: "a handler hands one transport and its route table to the shared router",
        check: () => ctx.files().inFolder(entries).should().adhereTo(
          (file) => !file.path.endsWith(".handler.ts") || (handlerTransport(file.path, transports) !== undefined && entersThroughRouter(file)),
          "[handler-enters-one-transport] pass the transport input, the module controllers and its route table to the shared router",
        ).check(ctx.opts),
      },
      {
        id: "http-handler-exports-an-app",
        title: "an HTTP handler exports its app without serving it",
        check: () => ctx.files().inFolder(entries).should().adhereTo(
          (file) => handlerTransport(file.path, transports) !== "http" || exportsHttpApp(file),
          "[http-handler-exports-an-app] export app and serve it only from the product entry",
        ).check(ctx.opts),
      },
      {
        id: "route-knows-its-transport",
        title: "each route declares a transport the product uses",
        check: () => ctx.files().inFolder(entries).should().adhereTo((file) =>
          !file.path.endsWith(".routes.ts") || routeSources(parse(file)).every((source) => {
            if (!source) return false;
            const kind = source.get("kind");
            if (!kind) return transports.length === 1;

            return ts.isStringLiteralLike(kind) && kind.text !== "lambda" && transports.includes(transportOf(kind.text));
          }), "[route-knows-its-transport] declare a source kind for a listed transport").check(ctx.opts),
      },
      {
        id: "route-table-is-typed",
        title: "a typed route table names a controller class and a static method's name",
        check: () => ctx.files().inFolder(entries).should().adhereTo(
          (file) => !file.path.endsWith(".routes.ts") || exportsRoutes(file),
          "[route-table-is-typed] export a typed Route table using Controller.method.name for each target",
        ).check(ctx.opts),
      },
      {
        id: "transport-translates-results",
        title: "each transport has one file that translates controller results",
        check: async () => {
          const misplaced = await ctx.files().inFolder(root + "/**").should().adhereTo(
            (file) => translators.includes(file.path) ||
              (!FAILURE_TO_CODE.test(file.content) && !mapsErrorFlag(file)),
            "[transport-translates-results] map failures only in the listed transport file under shared/framework/router",
          ).check(ctx.opts);
          const missing = allowEmptyLine && !globSync(entries + "/*.{handler,routes}.ts").length
            ? []
            : translators.filter((path) => !existsSync(path));

          return [...misplaced, ...missing.map((path) => ({
            fileInfo: { path },
            message: "[transport-translates-results] provide the translation file for this transport",
          }))];
        },
      },
      {
        id: "e2e-test-knows-only-the-call",
        title: "an end-to-end test and its fixtures import the test library and fixtures, nothing from the product",
        check: () => ctx.files().inFolder(endToEnd).should().adhereTo(
          (file) => relativeImports(file).every((path) => insideEndToEnd.test(path)),
          "[e2e-test-knows-only-the-call] import only the test library and fixtures: an end-to-end test knows how the product is called, never its source",
        ).check(ctx.opts),
      },
      {
        id: "controller-methods-are-static",
        title: "a backend controller extends BaseController and exposes static methods",
        check: () => ctx.files().inFolder(`${options.modules}/framework/controllers/**`).should().adhereTo(
          staticControllers,
          "[controller-methods-are-static] extend BaseController and make the public controller methods static",
        ).check(ctx.opts),
      },
    ],
  };
};
