import type { Options } from "factory/sdk";
import ts from "typescript";

export function selectedTransports(options: Options): string[] {
  const configured = options.settings.transports;

  return Array.isArray(configured) ? [...new Set(configured.filter((value): value is string => typeof value === "string"))] : [];
}

export function handlerTransport(path: string, transports: readonly string[]): string | undefined {
  const match = /(?:^|\/)([^/]+)\/framework\/handlers\/([^/]+)\.handler\.ts$/.exec(path);
  if (!match) return undefined;

  const [, module, stem] = match;
  if (stem === module) return transports.length === 1 ? transports[0] : undefined;
  if (!stem?.startsWith(module + ".")) return undefined;

  const suffix = stem.slice(module!.length + 1).split(".");
  const transport = suffix.at(-1)!;

  return suffix.length <= 2 && suffix.every(Boolean) && transports.includes(transport) ? transport : undefined;
}

export function transportOf(kind: string): string {
  return kind === "api-gateway" || kind === "domain-event" ? "lambda" : kind;
}

function propertiesOf(object: ts.ObjectLiteralExpression): Map<string, ts.Expression> {
  return new Map(object.properties.filter(ts.isPropertyAssignment).flatMap(({ name, initializer }) =>
    ts.isIdentifier(name) || ts.isStringLiteral(name) ? [[name.text, initializer] as const] : []));
}

export function routeSources(file: ts.SourceFile): Array<Map<string, ts.Expression> | undefined> {
  const bindings = new Map(file.statements.filter(ts.isVariableStatement).flatMap((statement) =>
    statement.declarationList.declarations.flatMap(({ name, initializer }) =>
      ts.isIdentifier(name) && initializer ? [[name.text, initializer] as const] : [])));

  function resolve(expression: ts.Expression, seen = new Set<ts.Expression>()): ts.ObjectLiteralExpression | undefined {
    if (seen.has(expression)) return undefined;
    seen.add(expression);

    if (ts.isObjectLiteralExpression(expression)) return expression;
    if (ts.isParenthesizedExpression(expression) || ts.isSatisfiesExpression(expression) || ts.isAsExpression(expression)) {
      return resolve(expression.expression, seen);
    }
    if (ts.isIdentifier(expression)) {
      const value = bindings.get(expression.text);

      return value && resolve(value, seen);
    }
    if (!ts.isPropertyAccessExpression(expression)) return undefined;
    const owner = resolve(expression.expression, seen);
    const value = owner && propertiesOf(owner).get(expression.name.text);

    return value && resolve(value, seen);
  }

  const routes: Array<Map<string, ts.Expression> | undefined> = [];
  const walk = (node: ts.Node): void => {
    if (ts.isObjectLiteralExpression(node)) {
      const properties = propertiesOf(node);
      const source = properties.get("source");
      const shorthand = node.properties.find((property) => ts.isShorthandPropertyAssignment(property) && property.name.text === "source");

      if (source || shorthand || properties.has("method") && properties.has("controller")) {
        const binding = source || (shorthand && ts.isShorthandPropertyAssignment(shorthand) ? shorthand.name : undefined);
        const object = binding && resolve(binding);

        routes.push(object ? propertiesOf(object) : undefined);
      }
    }

    ts.forEachChild(node, walk);
  };

  walk(file);

  return routes;
}
