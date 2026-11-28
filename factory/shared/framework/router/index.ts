export abstract class BaseController {}

export type Route<Source> = {
  source: Source;
  controller: typeof BaseController;
  method: string;
};

export class Router<Source, Request, Response> {
  private readonly controllers: ReadonlySet<typeof BaseController>;
  private readonly routes: readonly Route<Source>[];
  private readonly argument: (request: Request) => unknown;
  private readonly matches: (source: Source, request: Request) => boolean;

  constructor(controllers: readonly (typeof BaseController)[], routes: readonly Route<Source>[], matches: (source: Source, request: Request) => boolean, argument: (request: Request) => unknown = (request) => request) {
    this.controllers = new Set(controllers);
    this.routes = routes;
    this.matches = matches;
    this.argument = argument;
  }

  async route(request: Request): Promise<Response> {
    const found = this.routes.find(({ source }) => this.matches(source, request));
    if (!found) throw new Error("No route matches the request");
    if (!this.controllers.has(found.controller)) throw new Error(`Unknown controller ${found.controller.name}`);
    const method: unknown = Reflect.get(found.controller, found.method);
    if (typeof method !== "function") throw new Error(`Unknown controller method ${found.method}`);

    return Reflect.apply(method, found.controller, [this.argument(request)]) as Response;
  }
}

export type CliSource = { command: string; usage: string; eachProduct?: boolean };
export type CliRequest = { command: string; args: string[] };
