type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
type EventClass = { readonly name: string; readonly eventType?: string };

export type HttpSource = { kind: "http"; method: HttpMethod; path: string };
export type CliSource = { kind: "cli"; command: string; usage?: string };
export type McpSource = { kind: "mcp"; tool: string; description: string };

export type LambdaSource =
  | { kind: "api-gateway"; path: string; httpMethod: HttpMethod }
  | { kind: "domain-event"; event: EventClass; eventSource?: string };

export type RouteSource = HttpSource | CliSource | McpSource | LambdaSource;
