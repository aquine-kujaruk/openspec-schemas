import type { ControllerResult, FailureKind } from "./controller-result.ts";
import type { LambdaSource } from "./sources.ts";

export type { LambdaSource } from "./sources.ts";

export type LambdaRequest =
  | { routeKey?: string; rawPath: string; requestContext: { http: { method: string } } }
  | { resource?: string; path: string; httpMethod: string }
  | { "detail-type": string; source: string; detail: unknown };

export function matchesLambda(source: LambdaSource, request: LambdaRequest): boolean {
  if (source.kind === "domain-event") {
    return "detail-type" in request && request["detail-type"] === (source.event.eventType ?? source.event.name) &&
      (source.eventSource === undefined || request.source === source.eventSource);
  }

  if ("detail-type" in request) return false;

  if ("httpMethod" in request) {
    return request.httpMethod === source.httpMethod && (request.resource ?? request.path) === source.path;
  }

  if (request.requestContext.http.method !== source.httpMethod) return false;
  const route = request.routeKey === "$default" ? undefined : request.routeKey;

  return route === undefined ? request.rawPath === source.path : route === `${source.httpMethod} ${source.path}`;
}

const STATUSES: Record<FailureKind, number> = { refused: 403, invalid: 400, broken: 500 };

export function answer(result: ControllerResult): { statusCode: number; body: string } {
  const failure = result.failure;

  return {
    statusCode: failure ? STATUSES[failure.kind] : 200,
    body: JSON.stringify(failure ? { error: failure.message } : result.data ?? null),
  };
}
