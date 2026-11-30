import { projectOf } from "../hook-input.ts";

export abstract class BaseController {
  private static services: Record<string, unknown> = {};

  /** Stores the plant services `factory/plant.ts` builds; a later call adds to the earlier ones. */
  static register(services: Record<string, unknown>): void {
    BaseController.services = { ...BaseController.services, ...services };
  }

  /** A service the plant registered, typed by the controller that asks for it. */
  protected static plant<Service>(name: string): Service {
    if (!Object.hasOwn(BaseController.services, name)) throw new Error(`no plant service is registered as ${name}`);

    return BaseController.services[name] as Service;
  }

  /** The project the request is about: the hook's or Claude's project directory, else the working directory's. */
  protected static projectRoot(request: CliRequest): string {
    const cwd = typeof request.input.cwd === "string" ? request.input.cwd : request.workingDirectory;

    return projectOf(request.projectDirectory || cwd);
  }
}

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

export type CliSource = { command: string; usage: string; product?: boolean; input?: boolean };

export type CliRequest = {
  command: string;
  args: string[];
  input: Record<string, unknown>;
  workingDirectory: string;
  projectDirectory?: string;
};
