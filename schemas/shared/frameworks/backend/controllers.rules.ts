import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { classesOf, pascal, type Layer, type Options } from "factory/sdk";
import ts from "typescript";
import { routeSources, selectedTransports } from "./transports.ts";

const CONTROLLER = /\/framework\/controllers\/[\w-]+\.controller\.ts$/;
const SAGA = /\/framework\/sagas\/([\w-]+)\.saga\.ts$/;
const DELIVERY = /\/framework\/(?:handlers\/[\w.-]+\.(?:handler|routes)\.ts|[\w-]+\.composition\.ts)$/;
const FRAMEWORK_CONFIG = /\/framework\/(?:.*\/)?[^/]+\.(?:json|schema\.ts)$/;
const SHARED_FRAMEWORK = /\/shared\/framework\//;
const COMMAND = /^[a-z]+(?:-[a-z]+)* [a-z]+(?:-[a-z]+)*$/;

function commandsAreResourceFirst(path: string, content: string, onlyCli: boolean): boolean {
  const sourceFile = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);

  return routeSources(sourceFile).every((source) => {
    const kind = source?.get("kind");
    if (kind ? !ts.isStringLiteralLike(kind) || kind.text !== "cli" : !onlyCli) return true;
    const command = source?.get("command");

    return !command || !ts.isStringLiteralLike(command) || COMMAND.test(command.text);
  });
}

function constructsUseCases(path: string, content: string): boolean {
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
  const useCases = new Set<string>();

  for (const declaration of source.statements) {
    if (!ts.isImportDeclaration(declaration) || !ts.isStringLiteral(declaration.moduleSpecifier) ||
      !declaration.moduleSpecifier.text.includes("/application/use-cases/")) continue;

    const clause = declaration.importClause;
    if (clause?.name) useCases.add(clause.name.text);
    if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const binding of clause.namedBindings.elements) {
        if ((binding.propertyName ?? binding.name).text.endsWith("UseCase")) useCases.add(binding.name.text);
      }
    }
  }

  const visit = (node: ts.Node): void => {
    if (ts.isNewExpression(node) && ts.isIdentifier(node.expression)) useCases.delete(node.expression.text);

    ts.forEachChild(node, visit);
  };

  visit(source);

  return useCases.size === 0;
}

function publicCalls(path: string, content: string): string[][] {
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
  const calls: string[][] = [];

  for (const declaration of source.statements) {
    if (!ts.isClassDeclaration(declaration) || !declaration.name?.text.endsWith("Controller")) continue;

    for (const member of declaration.members) {
      if (!ts.isMethodDeclaration(member) || !member.body) continue;
      if (ts.isPrivateIdentifier(member.name) || member.modifiers?.some((modifier) =>
        modifier.kind === ts.SyntaxKind.PrivateKeyword || modifier.kind === ts.SyntaxKind.ProtectedKeyword,
      )) continue;

      const targets: string[] = [];
      const collect = (node: ts.Node): void => {
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
          node.expression.name.text === "execute") targets.push(node.expression.expression.getText(source));

        ts.forEachChild(node, collect);
      };

      collect(member.body);
      calls.push(targets);
    }
  }

  return calls;
}


/** A controller file that speaks the transport: it imports a terminal or `Io`, reads `process.`, or types a method to return a number. */
function speaksTransport(path: string, content: string): boolean {
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
  const imports = source.statements.filter(ts.isImportDeclaration);
  const terminal = imports.some((declaration) => {
    const from = ts.isStringLiteral(declaration.moduleSpecifier) ? declaration.moduleSpecifier.text : "";
    const names = declaration.importClause?.namedBindings && ts.isNamedImports(declaration.importClause.namedBindings)
      ? declaration.importClause.namedBindings.elements.map((binding) => (binding.propertyName ?? binding.name).text)
      : [];

    return /terminal/i.test(from) || names.some((name) => name === "Io" || name === "Terminal");
  });
  const usesTransport = (node: ts.Node): boolean =>
    ((ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) &&
      ts.isIdentifier(node.expression) && node.expression.text === "process") ||
    (ts.isMethodDeclaration(node) && node.type !== undefined && /^(?:Promise<\s*)?number\s*>?$/.test(node.type.getText(source))) ||
    ts.forEachChild(node, (child) => usesTransport(child) ? true : undefined) === true;

  return terminal || usesTransport(source);
}

/** A controller file that holds wiring: an exported ports type, a module-level `let`, or an exported `configure…` function. */
function holdsWiring(path: string, content: string): boolean {
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
  const exportedNode = (node: ts.Node) => Boolean(ts.canHaveModifiers(node) && ts.getModifiers(node)?.some((item) => item.kind === ts.SyntaxKind.ExportKeyword));

  return source.statements.some((statement) =>
    ((ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) && exportedNode(statement) && statement.name.text.endsWith("Ports")) ||
    (ts.isVariableStatement(statement) && (statement.declarationList.flags & ts.NodeFlags.Let) !== 0) ||
    (ts.isFunctionDeclaration(statement) && exportedNode(statement) && Boolean(statement.name?.text.startsWith("configure"))));
}

function parsesConfiguration(json: string): boolean {
  const path = json.replace(/\.json$/, ".schema.ts");
  if (!existsSync(path)) return false;

  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
  const imports = source.statements.filter(ts.isImportDeclaration);
  const zodNames = new Set<string>();
  const bindings = new Map<string, ts.Node>();

  for (const { importClause, moduleSpecifier } of imports) {
    if (!importClause) continue;
    const specifier = ts.isStringLiteral(moduleSpecifier) ? moduleSpecifier.text : "";
    const { name, namedBindings } = importClause;

    if (specifier !== "zod") {
      if (name) bindings.set(name.text, moduleSpecifier);
      continue;
    }

    if (name) zodNames.add(name.text);
    if (namedBindings && ts.isNamespaceImport(namedBindings)) zodNames.add(namedBindings.name.text);
    if (namedBindings && ts.isNamedImports(namedBindings))
      for (const item of namedBindings.elements) zodNames.add(item.name.text);
  }

  if (!zodNames.size) return false;

  const bind = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
      bindings.set(node.name.text, node.initializer);

    ts.forEachChild(node, bind);
  };

  bind(source);

  const refersTo = (node: ts.Node, matches: (node: ts.Node) => boolean, seen: ReadonlySet<ts.Node> = new Set()): boolean => {
    if (seen.has(node)) return false;
    if (matches(node)) return true;

    if (ts.isIdentifier(node)) {
      const value = bindings.get(node.text);
      if (value) return refersTo(value, matches, new Set([...seen, node]));
    }

    return ts.forEachChild(node, (child) => refersTo(child, matches, seen) ? true : undefined) === true;
  };

  const name = basename(json);
  const sameFile = (node: ts.Node) => ts.isStringLiteralLike(node) && (node.text === name || node.text === "./" + name);
  const zodValue = (node: ts.Node) => ts.isIdentifier(node) && zodNames.has(node.text);

  const validates = (node: ts.Node): boolean => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.arguments[0] &&
        /^(?:parse|safeParse)(?:Async)?$/.test(node.expression.name.text) &&
        refersTo(node.expression.expression, zodValue) && refersTo(node.arguments[0], sameFile)) return true;

    return ts.forEachChild(node, (child) => validates(child) ? true : undefined) === true;
  };

  return validates(source);
}

/** A bounded context's backend framework composes its use cases and coordinates with other contexts through sagas. */
export const controllers = (o: Options): Layer => {
  const transports = selectedTransports(o);
  const root = o.modules.replace(/\/\*$/, "");
  const controllersAt = `${o.modules}/framework/controllers/**`;
  const sagasAt = `${o.modules}/framework/sagas/**`;

  return {
    name: "controllers",
    fallow: {
      zones: [{ name: "controllers", patterns: [controllersAt, `${root}/shared/framework/**`, `${o.modules}/framework/*.composition.ts`, `${o.modules}/framework/**/*.schema.ts`] }, { name: "sagas", patterns: [sagasAt] }],
      boundaries: [],
      forbiddenCalls: [],
    },
    archunit: (ctx) => {
      const modules = () => globSync(o.modules, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== "shared")
        .map((entry) => entry.name);
      const foreignImports = (folder: string) => {
        const names = modules();

        return names.flatMap((source) => names.filter((target) => target !== source).map((target) =>
          ctx.files().inFolder(`${root}/${source}/framework/${folder}/**`)
            .shouldNot().dependOnFiles().inFolder(`${root}/${target}/**`).check(ctx.opts),
        ));
      };

      return [
        {
          id: "cli-commands-are-noun-verb",
          title: "a CLI command names its resource, then the verb",
          check: () => !transports.includes("cli") ? Promise.resolve([]) : ctx.files().inFolder(`${o.modules}/framework/handlers/**`).should().adhereTo(
            (file) => !file.path.endsWith(".routes.ts") || commandsAreResourceFirst(file.path, file.content, transports.length === 1),
            "[cli-commands-are-noun-verb] declare commands as resource followed by verb, for example work-order validate",
          ).check(ctx.opts),
        },
        {
          id: "controllers-vocabulary",
          title: "a module's framework holds controllers, sagas and its transport bindings",
          check: () => ctx.files().inFolder(`${o.modules}/framework/**`).should().adhereTo(
            (file) => CONTROLLER.test(file.path) || SAGA.test(file.path) || DELIVERY.test(file.path) || FRAMEWORK_CONFIG.test(file.path) || SHARED_FRAMEWORK.test(file.path),
            "[controllers-vocabulary] place controllers, sagas and transport bindings in their framework locations",
          ).check(ctx.opts),
        },
        {
          id: "framework-json-has-schema",
          title: "framework JSON has a sibling Zod schema that validates it on load",
          check: async () => globSync(`${o.modules}/framework/**/*.json`)
            .filter((file) => !parsesConfiguration(file))
            .map((path) => ({ fileInfo: { path }, message: "[framework-json-has-schema] validate this JSON on load with the Zod schema in its sibling .schema.ts file" })),
        },
        {
          id: "controller-returns-a-result",
          title: "a controller returns a ControllerResult and never speaks the transport",
          check: () => ctx.files().inFolder(controllersAt).should().adhereTo(
            (file) => !speaksTransport(file.path, file.content),
            "[controller-returns-a-result] return a ControllerResult (data, lines, a failure kind); write to no terminal, return no exit code and read no process.: the transport file of shared/framework/router does that",
          ).check(ctx.opts),
        },
        {
          id: "controller-holds-no-wiring",
          title: "a controller declares no ports, no module-level let and no configure function",
          check: () => ctx.files().inFolder(controllersAt).should().adhereTo(
            (file) => !holdsWiring(file.path, file.content),
            "[controller-holds-no-wiring] build the module's adapters, repositories, use cases and sagas from their classes in the controller; keep no ports type, no module-level let and no configure function",
          ).check(ctx.opts),
        },
        {
          id: "controller-composes-its-module",
          title: "a controller builds its module and reaches no other module",
          check: async () => (await Promise.all([
            ctx.files().inFolder(controllersAt).should().adhereTo(
              (file) => constructsUseCases(file.path, file.content),
              "[controller-composes-its-module] construct the imported use cases in the controller file",
            ).check(ctx.opts),
            ...foreignImports("controllers"),
          ])).flat(),
        },
        {
          id: "controller-method-per-use-case",
          title: "each public controller method calls one distinct use case or saga",
          check: () => ctx.files().inFolder(controllersAt).should().adhereTo((file) => {
            const calls = publicCalls(file.path, file.content);
            const module = file.path.split("/framework/")[0];
            const useCases = globSync(`${module}/application/use-cases/**/*.use-case.ts`);

            return calls.length >= useCases.length && calls.every((targets) => targets.length === 1) &&
              new Set(calls.flat()).size === calls.length;
          }, "[controller-method-per-use-case] each use case has one public method and each method executes one use case or saga").check(ctx.opts),
        },
        {
          id: "module-has-a-controller",
          title: "a module with use cases holds a controller under framework/controllers",
          check: async () => modules().flatMap((name) => {
            const module = `${root}/${name}`;
            const hasController = globSync(`${module}/framework/controllers/*.controller.ts`, { withFileTypes: true })
              .some((entry) => entry.isFile());

            if (hasController) return [];

            return globSync(`${module}/application/use-cases/**/*.use-case.ts`, { withFileTypes: true })
              .filter((entry) => entry.isFile())
              .map((entry) => ({
                fileInfo: { path: join(entry.parentPath, entry.name) },
                message: "[module-has-a-controller] expose this module's use cases through a controller in framework/controllers; a module with no controller escapes every controller rule",
              }));
          }),
        },
        {
          id: "saga-orchestrates-use-cases",
          title: "a saga is a class that orchestrates use cases and touches no resource",
          check: async () => (await Promise.all([
            ctx.files().inFolder(sagasAt).should().adhereTo((file) => {
              const name = pascal(basename(file.path, ".saga.ts"));

              return SAGA.test(file.path) && classesOf(file.content).some((entry) => entry.exported && entry.name === `${name}Saga`);
            }, "[saga-orchestrates-use-cases] export the <Name>Saga class from <name>.saga.ts").check(ctx.opts),
            ctx.files().inFolder(sagasAt).shouldNot().dependOnFiles()
              .inFolder(`${o.modules}/infrastructure/{adapters,repository-implementations}/**`).check(ctx.opts),
            ...foreignImports("sagas"),
          ])).flat(),
        },
      ];
    },
  };
};
