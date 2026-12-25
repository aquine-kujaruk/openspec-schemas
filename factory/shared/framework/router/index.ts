import { OpenSpecAdapter } from "../../infrastructure/adapters/openspec.adapter.ts";
import type { ControllerResult, FailureKind } from "./controller-result.ts";
import { projectOf } from "../hook-input.ts";
import type { AccessParams } from "../../domain/schemas/turn.schema.ts";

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

  protected static activeChanges(root: string): string[] {
    return new OpenSpecAdapter(root).activeChanges(root);
  }

  protected static activeOrder(root: string, name: string | undefined, prompt: string): { name: string } | { failure: { kind: FailureKind; message: string } } {
    const known = this.activeChanges(root);
    if (name && known.includes(name)) return { name };

    return { failure: { kind: "invalid", message: `${prompt} Changes: ${known.join(", ") || "none"}` } };
  }

  /** What the operation answers, or its refusal as a failure of that kind; any other error goes on. */
  protected static async answered(
    kind: FailureKind, refusal: abstract new (...args: never[]) => Error, operation: () => Promise<ControllerResult>,
  ): Promise<ControllerResult> {
    try {
      return await operation();
    } catch (cause) {
      if (cause instanceof refusal) return { failure: { kind, message: cause.message } };

      throw cause;
    }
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
  private readonly matches: (source: Source, request: Request) => boolean;

  constructor(controllers: readonly (typeof BaseController)[], routes: readonly Route<Source>[], matches: (source: Source, request: Request) => boolean) {
    this.controllers = new Set(controllers);
    this.routes = routes;
    this.matches = matches;
  }

  static forCli(controller: typeof BaseController, routes: readonly Route<CliSource>[]): Router<CliSource, CliRequest, ControllerResult> {
    return new Router([controller], routes, (source, request) => source.command === request.command);
  }

  async route(request: Request): Promise<Response> {
    const found = this.routes.find(({ source }) => this.matches(source, request));
    if (!found) throw new Error("No route matches the request");
    if (!this.controllers.has(found.controller)) throw new Error(`Unknown controller ${found.controller.name}`);
    const method: unknown = Reflect.get(found.controller, found.method);
    if (typeof method !== "function") throw new Error(`Unknown controller method ${found.method}`);

    return Reflect.apply(method, found.controller, [request]) as Response;
  }
}

/** What a command uses that a run at the same time could change: the files of the checkout and the GitHub issues. */
export type SharedUse = { checkout?: AccessParams; issues?: AccessParams };

export type CliSource = { command: string; usage: string; product?: boolean; input?: boolean; uses?(args: string[]): SharedUse };

export type CliRequest = {
  command: string;
  args: string[];
  input: Record<string, unknown>;
  workingDirectory: string;
  projectDirectory?: string;
};
