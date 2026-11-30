import type { Layer, Options } from "factory/sdk";
import ts from "typescript";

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
const TRANSPORT_FILE = /\/shared\/framework\/router\/(?!index\.ts$)[\w-]+\.ts$/;

export const handlers = (options: Options): Layer => {
  const entries = `${options.modules}/framework/handlers/**`;

  return {
    name: "handlers",
    fallow: { zones: [{ name: "handlers", patterns: [entries] }], boundaries: [], forbiddenCalls: [] },
    archunit: (ctx) => [
      {
        id: "handler-enters-one-transport",
        title: "a handler hands one transport and its route table to the shared router",
        check: () => ctx.files().inFolder(entries).should().adhereTo(
          (file) => !file.path.endsWith(".handler.ts") || entersThroughRouter(file),
          "[handler-enters-one-transport] pass the transport input, the module controllers and its route table to the shared router",
        ).check(ctx.opts),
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
        title: "only the transport file of shared/framework/router maps a failure kind to an exit code or a status",
        check: () => ctx.files().inFolder(`${options.modules}/**`).should().adhereTo(
          (file) => TRANSPORT_FILE.test(file.path) || !FAILURE_TO_CODE.test(file.content),
          "[transport-translates-results] return the failure kind in the ControllerResult and let the transport file of shared/framework/router turn it into an exit code or a status",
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
