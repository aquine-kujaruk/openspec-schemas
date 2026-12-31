import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { DefaultSchemaResponseSchema, ConfigResponseSchema, CoreModuleResponseSchema, DefinitionModuleResponseSchema, ProjectConfigModuleResponseSchema, WorkstreamModuleResponseSchema } from "../adapter-interfaces/catalog.adapter-interface.ts";
import { dirname, join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parse, stringify } from "yaml";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { EngineeringException } from "../../domain/exceptions/engineering.exceptions.ts";
import { isLegacy, ProcessResponseSchema, type CatalogAdapterInterface, type LegacyProductEntry, type ProcessResponse } from "../adapter-interfaces/catalog.adapter-interface.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";

import type {
  ActiveProjectDefinitions, Architecture, BuildWorkstreams, FactoryConfig, Product,
  ProductConfiguration, ProductDefinitions, ProductEntry, WorkCenterFolders,
} from "../adapter-interfaces/plant.adapter-interface.ts";

import type {
  CatalogDefinitionResponse, CatalogResourceKind as Kind, CatalogSchema, CoreDefinition, MisplacedResource as Misplaced,
  ProjectConfig, SchemaDefinition, TopologyParams, WorkstreamDeclaration,
} from "../adapter-interfaces/catalog.adapter-interface.ts";

const { existsSync, globSync, mkdirSync, readdirSync, readFileSync, writeFileSync } = new FileSystemAdapter();

const loadProjectConfig = async (path: string, loadModule: (specifier: string) => Promise<unknown>): Promise<ProjectConfig> => {
  const parsed = ProjectConfigModuleResponseSchema.safeParse(await loadModule(pathToFileURL(path).href));
  if (parsed.success) return parsed.data.default;

  const issue = parsed.error.issues[0];
  const [exportName, products, name, field] = issue?.path ?? [];
  const entryRefused = field === "root" || field === "schema" || field === undefined;

  const message = exportName === "default" && products === "products" && name !== undefined && entryRefused
    ? `the product ${String(name)} in factory.config.ts needs both a root and a schema, or a root and legacy: true`
    : `Invalid project configuration in ${path}`;

  throw new EngineeringException(message, { cause: parsed.error });
};

function createProcessCatalog<Validator>(
  PACKAGE_ROOT: string,
  SOURCE_EXT: string,
  loadModule: (specifier: string) => Promise<unknown>,
  validatorModule: { parse(input: unknown): { default: Validator } },
) {
  const SCHEMAS = HarnessAdapter.paths.schemaCatalogue;

  const SHARED = "shared";

  const CORES = "cores";

  const coreFolder = (id: string): string => join(SHARED, CORES, id);

  const corePath = (root: string, id: string): string =>
    join(root, SCHEMAS, coreFolder(id), `core${SOURCE_EXT}`);

  const coreNames = (root = PACKAGE_ROOT): string[] =>
    existsSync(join(root, SCHEMAS, SHARED, CORES))
      ? readdirSync(join(root, SCHEMAS, SHARED, CORES))
          .filter((id) => existsSync(corePath(root, id)))
          .sort()
      : [];

  const definitionPath = (root: string, name: string): string =>
    join(root, SCHEMAS, name, `schema${SOURCE_EXT}`);

  const schemaNames = (root = PACKAGE_ROOT): string[] =>
    existsSync(join(root, SCHEMAS))
      ? readdirSync(join(root, SCHEMAS))
          .filter(
            (name) => name !== SHARED && existsSync(definitionPath(root, name)),
          )
          .sort()
      : [];

  const load = async <Loaded>(path: string, response: { parse(input: unknown): { default: Loaded } }): Promise<Loaded> =>
    response.parse(await loadModule(pathToFileURL(path).href)).default;

  const chain = async (
    name: string,
    root = PACKAGE_ROOT,
    seen: string[] = [],
  ): Promise<string[]> => {
    const path = definitionPath(root, name);

    if (!existsSync(path))
      throw new EngineeringException(
        `no schema is called ${name}; schemas: ${schemaNames(root).join(", ")}`,
        { cause: { root } },
      );

    if (seen.includes(name))
      throw new EngineeringException(
        `schema ${name} extends itself: ${[...seen, name].join(" → ")}`,
        { cause: { root } },
      );

    const written = await load(path, DefinitionModuleResponseSchema);

    return "extends" in written
      ? [name, ...(await chain(written.extends, root, [...seen, name]))]
      : [name];
  };

  const definitionFiles = async (
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<string[]> =>
    (await chain(name, root)).map((name) => definitionPath(root, name));

  const writtenDefinition = async (
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<CatalogDefinitionResponse> => {
    const written = await load(
      definitionPath(root, name), DefinitionModuleResponseSchema,
    );

    if (!("extends" in written)) return written;
    const { extends: base, ...overrides } = written;

    const inherited = await writtenDefinition(base, root);

    return { ...inherited, ...overrides, defaults: { ...inherited.defaults, ...overrides.defaults } };
  };

  const loadCore = async (
    id: string,
    namedBy: string,
    root = PACKAGE_ROOT,
  ): Promise<CoreDefinition> => {
    if (!existsSync(corePath(root, id)))
      throw new EngineeringException(
        `schema ${namedBy} names the core ${id}, which does not exist; cores: ${coreNames(root).join(", ") || "none"}`,
        { cause: { root } },
      );

    return load(corePath(root, id), CoreModuleResponseSchema);
  };

  const joinTopology = (core: TopologyParams, own: TopologyParams): TopologyParams => {
    const joined: TopologyParams = { ...core };

    for (const [id, { dependsOn }] of Object.entries(own))
      joined[id] = {
        dependsOn: [...new Set([...(core[id]?.dependsOn ?? []), ...dependsOn])],
      };

    return joined;
  };

  const loadPackageDefinition = async (
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<CatalogDefinitionResponse> => {
    const definition = await withCore(
      await writtenDefinition(name, root),
      name,
      root,
    );

    const spike = definition.spike?.workstream;

    if (spike && !definition.workstreams.includes(spike))
      throw new EngineeringException(
        `schema ${name} names ${spike} as its spike workstream, which is not one of its workstreams: ${definition.workstreams.join(", ") || "none"}`,
        { cause: { root } },
      );

    return definition;
  };

  const runtimeDefinition = (definition: CatalogDefinitionResponse): SchemaDefinition => ({
    ...definition,
    defaults: ConfigResponseSchema.parse(definition.defaults),
  });

  const loadDefinition = async (name: string, root = PACKAGE_ROOT) => {
    const definition = await loadPackageDefinition(name, root);

    return runtimeDefinition(definition);
  };

  const withCore = async (
    written: CatalogDefinitionResponse,
    name: string,
    root: string,
  ): Promise<CatalogDefinitionResponse> => {
    if (!written.core) return written;
    const core = await loadCore(written.core, name, root);

    const again = written.workstreams.filter((id) =>
      core.workstreams.includes(id),
    );

    if (again.length)
      throw new EngineeringException(
        `schema ${name} names the workstream ${again.join(", ")}, which its core ${core.name} already lists: name only the workstreams the schema adds`,
        { cause: { root } },
      );

    const coreChecks = core.checks ?? [];

    const repeated = (written.checks ?? []).find((each) =>
      coreChecks.some((own) => own.id === each.id),
    );

    if (repeated)
      throw new EngineeringException(
        `schema ${name} declares the check ${repeated.id}, which its core ${core.name} already declares: declare only the checks the schema adds`,
        { cause: { root } },
      );

    return {
      ...written,
      workstreams: [...core.workstreams, ...written.workstreams],
      checks: [...coreChecks, ...(written.checks ?? [])],
      defaults: {
        ...written.defaults,
        workstreams: joinTopology(
          core.topology,
          written.defaults.workstreams ?? {},
        ),
      },
    };
  };

  const KINDS = {
    core: (id: string) => join(CORES, id, `core${SOURCE_EXT}`),
    workstream: (id: string) =>
      join("workstreams", id, `workstream${SOURCE_EXT}`),
    validator: (id: string) => join("validators", id, `validator${SOURCE_EXT}`),
    "question policy": (id: string) => join("questions", `${id}.md`),
    template: (id: string) => join("templates", id),
  } as const;

  const named = (definition: CatalogDefinitionResponse): Array<{ kind: Kind; id: string }> => [
    ...definition.workstreams.map((id) => ({ kind: "workstream" as const, id })),
    { kind: "validator", id: definition.validator },
    { kind: "question policy", id: definition.questions },
    ...definition.artifacts.map((artifactDefinition) => ({ kind: "template" as const, id: artifactDefinition.template })),
  ];

  const loadPackageSchema = async (
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<CatalogSchema<Validator>> =>
    schemaOf(await loadPackageDefinition(name, root), await chain(name, root), root);

  const withRuntimeConfig = (schema: CatalogSchema<Validator>): CatalogSchema<Validator, SchemaDefinition> => ({
    ...schema,
    definition: runtimeDefinition(schema.definition),
  });

  const loadSchema = async (name: string, root = PACKAGE_ROOT) =>
    withRuntimeConfig(await loadPackageSchema(name, root));

  const schemaOf = async (
    definition: CatalogDefinitionResponse,
    chained: string[],
    root: string,
  ): Promise<CatalogSchema<Validator>> => {
    const { name } = definition;

    const folders = [
      ...chained,
      ...(definition.core ? [coreFolder(definition.core)] : []),
      SHARED,
    ].map((name) => join(root, SCHEMAS, name));

    const resources: CatalogSchema<Validator>["resources"] = [];

    const resource = (kind: Kind, id: string): string => {
      const file = folders
        .map((folder) => join(folder, KINDS[kind](id)))
        .find((file) => existsSync(file));

      if (!file)
        throw new EngineeringException(
          `schema ${name} names the ${kind} ${id}, which does not exist`,
          { cause: { root } },
        );

      resources.push({ kind, id, file });

      return file;
    };

    if (definition.core)
      resources.push({
        kind: "core",
        id: definition.core,
        file: corePath(root, definition.core),
      });

    const workstreams: Record<string, WorkstreamDeclaration> = {};
    const workstreamDirs: Record<string, string> = {};

    for (const id of definition.workstreams) {
      const file = resource("workstream", id);
      workstreams[id] = await load(file, WorkstreamModuleResponseSchema);
      workstreamDirs[id] = dirname(file);
    }

    const validator = await load(
      resource("validator", definition.validator), validatorModule,
    );

    const questions = readFileSync(
      resource("question policy", definition.questions),
      "utf8",
    );

    const templates: Record<string, string> = {};

    for (const { template } of definition.artifacts)
      templates[template] = readFileSync(
        resource("template", template),
        "utf8",
      );

    const rubricIn = (names: string[]) =>
      names
        .map((name) => join(root, SCHEMAS, name, "review/RUBRIC.md"))
        .find((file) => existsSync(file));

    const rubrics = [
      ...(definition.core ? [rubricIn([coreFolder(definition.core)])] : []),
      rubricIn([...chained, SHARED]),
    ].filter((found): found is string => found !== undefined);

    return {
      definition,
      workstreams,
      validator,
      questions,
      templates,
      workstreamDirs,
      rubrics,
      resources,
    };
  };

  const holderNames = async (root = PACKAGE_ROOT): Promise<string[]> => {
    const cores = new Set<string>();
    const schemas: string[] = [];

    for (const name of schemaNames(root)) {
      const written = await writtenDefinition(name, root);
      if (written.core) cores.add(written.core);
      if (written.workstreams.length) schemas.push(name);
    }

    return [...[...cores].sort(), ...schemas];
  };

  const loadHolder = async (
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<CatalogSchema<Validator, SchemaDefinition>> => {
    if (schemaNames(root).includes(name)) return loadSchema(name, root);
    const naming: string[][] = [];

    for (const schema of schemaNames(root))
      if ((await writtenDefinition(schema, root)).core === name)
        naming.push(await chain(schema, root));

    const base = naming[0]?.find((candidate) => naming.every((chain) => chain.includes(candidate)));

    if (!base)
      throw new EngineeringException(
        `nothing holds ${name}: holders: ${(await holderNames(root)).join(", ")}`,
        { cause: { root } },
      );

    const written = await writtenDefinition(base, root);
    const { examples = {} } = await loadCore(name, name, root);

    const alone = {
      ...written,
      name,
      core: name,
      workstreams: [],
      defaults: { ...written.defaults, ...examples },
    };

    const definition = await withCore(alone, name, root);

    return withRuntimeConfig(await schemaOf(definition, await chain(base, root), root));
  };

  const misplaced = async (root = PACKAGE_ROOT): Promise<Misplaced[]> => {
    const names = schemaNames(root);

    const chains = Object.fromEntries(
      await Promise.all(
        names.map(async (name) => [name, await chain(name, root)] as const),
      ),
    );

    const cores = coreNames(root);
    const holders = [...names, SHARED, ...cores.map(coreFolder)];

    const heldIn = (kind: Kind, id: string): string[] =>
      holders.filter((name) =>
        existsSync(join(root, SCHEMAS, name, KINDS[kind](id))),
      );

    const namers = new Map<string, { kind: Kind; id: string; namedBy: string[] }>();
    const namedCores = new Set<string>();

    for (const name of names) {
      const written = await writtenDefinition(name, root);
      if (written.core) namedCores.add(written.core);

      for (const { kind, id } of named(written)) {
        const entry = namers.get(`${kind}:${id}`) ?? { kind, id, namedBy: [] };
        if (!entry.namedBy.includes(name)) entry.namedBy.push(name);
        namers.set(`${kind}:${id}`, entry);
      }
    }

    const found: Misplaced[] = [];

    for (const { kind, id, namedBy: namedBy } of namers.values()) {
      const held = heldIn(kind, id);
      if (!held.length) continue;
      const base = namedBy.find((candidate) => namedBy.every((name) => chains[name]!.includes(candidate)));
      const belongs = base ?? SHARED;

      if (held.length !== 1 || held[0] !== belongs)
        found.push({ kind, id, held, belongs });
    }

    for (const core of [...namedCores].filter((chain) => cores.includes(chain)))
      for (const id of (await loadCore(core, core, root)).workstreams) {
        const held = heldIn("workstream", id);
        const belongs = coreFolder(core);

        if (held.length && (held.length !== 1 || held[0] !== belongs))
          found.push({ kind: "workstream", id, held, belongs });
      }

    return found;
  };

  const projectSchemaName = async (
    project: string,
    root = PACKAGE_ROOT,
  ): Promise<string> => {
    const names = schemaNames(root);
    const building: string[] = [];

    for (const name of names)
      if ((await loadPackageDefinition(name, root)).workstreams.length)
        building.push(name);

    if (building.length <= 1) return building[0] ?? names[0]!;
    const path = join(project, "factory.config.ts");

    const chosen = existsSync(path)
      ? (await loadProjectConfig(path, loadModule)).schema
      : undefined;

    if (chosen && building.includes(chosen)) return chosen;
    if (resolve(project) === resolve(root)) return building[0]!;

    throw new EngineeringException(
      `this project has ${building.length} schemas that build product code (${building.join(", ")}): declare its products by folder as \`products\` in factory.config.ts, or name the one its tools are composed from as \`schema\``,
      { cause: { root } },
    );
  };

  return {
    SCHEMAS,
    SHARED,
    CORES,
    coreFolder,
    coreNames,
    schemaNames,
    chain,
    definitionFiles,
    writtenDefinition,
    loadCore,
    loadDefinition,
    KINDS,
    named,
    loadSchema,
    loadPackageSchema,
    holderNames,
    loadHolder,
    misplaced,
    projectSchemaName,
  };
}

function createProductCatalog(
  PACKAGE_ROOT: string,
  { loadDefinition, loadHolder, projectSchemaName }: ProductDefinitions,
  environment: () => Record<string, string | undefined>,
  resolveConfig: ProductConfiguration,
  loadModule: (specifier: string) => Promise<unknown>,
) {
  const PRODUCT_VARIABLE = "FACTORY_PRODUCT";

  const HOLDER_VARIABLE = "FACTORY_HOLDER";

  const readProjectConfig = async (
    project: string,
  ): Promise<ProjectConfig | undefined> => {
    const path = join(project, "factory.config.ts");
    if (!existsSync(path)) return undefined;

    return loadProjectConfig(path, loadModule);
  };

  const under = (root: string, path: string): string =>
    root === "." ? path : posix.join(root, path);

  const resolveProduct = (
    defaults: FactoryConfig,
    top: ProjectConfig | undefined,
    name: string,
    entry: Exclude<ProductEntry, LegacyProductEntry>,
    others: string[] = [],
  ): FactoryConfig => {
    const { products: _products, schema: _schema, ...shared } = top ?? {};
    const { root, schema: _own, legacy: _legacy, ...own } = entry;
    const merged = resolveConfig(defaults, shared, own);

    const productSpecs =
      own.productSpecs ??
      defaults.productSpecs.replace(
        /^openspec\/specs\//,
        `openspec/specs/${name}/`,
      );

    return {
      ...merged,
      modules: under(root, merged.modules),
      acceptance: under(root, merged.acceptance),
      integration: under(root, merged.integration),
      unit: under(root, merged.unit),
      e2e: under(root, merged.e2e),
      ...(merged.testsOutsideModules ? { testsOutsideModules: merged.testsOutsideModules.map((folder) => under(root, folder)) } : {}),
      entry: merged.entry.map((entry) => under(root, entry)),
      productSpecs,
      elsewhere: others.map((other) => `${other}/**`),
      allowUnmatched: [
        ...new Set([
          ...merged.allowUnmatched,
          ...merged.allowUnmatched.map((pattern) => under(root, pattern)),
          ...others.map((other) => `${other}/**`),
        ]),
      ],
    };
  };

  const settingsFor = (name: string, definition: SchemaDefinition, config: FactoryConfig) => {
    if (!definition.settings) return {};

    const parsed = definition.settings.safeParse(config.settings);

    if (!parsed.success) {
      throw new EngineeringException(`${name || "(root)"}: ${parsed.error.message}`, { cause: parsed.error });
    }

    return parsed.data;
  };

  const projectProducts = async (
    project: string,
    root = PACKAGE_ROOT,
  ): Promise<Product[]> => {
    const top = await readProjectConfig(project);
    const declared = Object.entries(top?.products ?? {});

    if (!declared.length) {
      const schema = await projectSchemaName(project, root);
      const definition = await loadDefinition(schema, root);
      const config = resolveConfig(definition.defaults, top);

      return [
        {
          name: "",
          root: ".",
          schema,
          config: { ...config, settings: settingsFor("", definition, config) },
          elsewhere: [],
        },
      ];
    }

    const products: Product[] = [];

    for (const [name, entry] of declared) {
      if (isLegacy(entry)) continue;

      const definition = await loadDefinition(entry.schema, root);

      const others = declared
        .filter(([eachName]) => eachName !== name)
        .map(([, entry]) => entry.root);

      const config = resolveProduct(definition.defaults, top, name, entry, others);

      products.push({
        name,
        root: entry.root,
        schema: entry.schema,
        config: { ...config, settings: settingsFor(name, definition, config) },
        elsewhere: others.map((other) => `${other}/**`),
      });
    }

    return products;
  };

  const legacyProducts = async (project: string): Promise<Array<{ name: string; root: string }>> =>
    Object.entries((await readProjectConfig(project))?.products ?? {})
      .filter(([, entry]) => isLegacy(entry))
      .map(([name, entry]) => ({ name, root: entry.root }));

  const declaresProducts = async (project: string): Promise<boolean> =>
    Object.keys((await readProjectConfig(project))?.products ?? {}).length > 0;

  const productNamed = async (
    project: string,
    name: string,
    root = PACKAGE_ROOT,
  ): Promise<Product> => {
    const products = await projectProducts(project, root);
    const found = products.find((pattern) => pattern.name === name);

    if (!found)
      throw new EngineeringException(
        `this project has no product called ${name}; products: ${products.map((pattern) => pattern.name || "(the root)").join(", ")}`,
        { cause: { project } },
      );

    return found;
  };

  const currentProduct = async (
    project: string,
    root = PACKAGE_ROOT,
  ): Promise<Product> => {
    const holder = environment()[HOLDER_VARIABLE];

    if (holder && resolve(project) === resolve(root)) {
      const { definition } = await loadHolder(holder, root);
      const config = resolveConfig(definition.defaults, await readProjectConfig(project));
      const sample = { ...config, settings: definition.exampleSettings ?? config.settings };

      return {
        name: "",
        root: ".",
        schema: holder,
        config: definition.settings
          ? { ...sample, settings: settingsFor("", definition, sample) }
          : sample,
        elsewhere: [],
      };
    }

    const products = await projectProducts(project, root);
    const named = environment()[PRODUCT_VARIABLE];
    if (named) return productNamed(project, named, root);
    if (products.length === 1) return products[0]!;

    throw new EngineeringException(
      `this project has ${products.length} products (${products.map((pattern) => pattern.name).join(", ")}): name the one to work on with --product <name>`,
      { cause: { project } },
    );
  };

  const productHolding = (
    products: Product[],
    path: string,
  ): Product | undefined =>
    products
      .filter(
        (pattern) =>
          pattern.root === "." || path === pattern.root || path.startsWith(`${pattern.root}/`),
      )
      .sort((first, candidate) => candidate.root.length - first.root.length)[0];

  const projectConfig = async (project: string): Promise<FactoryConfig> =>
    (await currentProduct(project)).config;

  const productOf = async (
    project: string,
    named?: string,
  ): Promise<Product> =>
    named ? productNamed(project, named) : currentProduct(project);

  const productRoots = (config: FactoryConfig): string[] => {
    const roots = ModuleRootsValueObject.of(config);

    return [
      config.modules.replace(/\/\*$/, ""),
      roots.testPattern("acceptance"),
      roots.testPattern("integration"),
      roots.testPattern("unit"),
    ];
  };

  return {
    PRODUCT_VARIABLE,
    HOLDER_VARIABLE,
    readProjectConfig,
    resolveProduct,
    projectProducts,
    legacyProducts,
    declaresProducts,
    productNamed,
    currentProduct,
    productHolding,
    projectConfig,
    productOf,
    productRoots,
  };
}

function createActiveProject<Validator>(
  PROJECT_ROOT: string,
  SOURCE_EXT: string,
  { loadHolder, currentProduct }: ActiveProjectDefinitions<Validator>,
  loadWorkstreams: BuildWorkstreams,
) {
  const WORKSTREAM_DIRS: Record<string, string> = {};
  const RUBRICS: string[] = [];
  const EXAMPLE_FILES: string[] = [];

  const loadProject = async () => {
    const product = await currentProduct(PROJECT_ROOT);
    const schema = await loadHolder(product.schema);
    const defaults = schema.definition.defaults;
    const config = product.config;
    const RULES = `.rules${SOURCE_EXT}`;

    const folders: WorkCenterFolders = Object.fromEntries(
      Object.keys(schema.workstreams).map((id) => [
        id,
        {
          layerFiles: readdirSync(schema.workstreamDirs[id]!)
            .filter((file) => file.endsWith(RULES))
            .map((file) => file.slice(0, -RULES.length)),
        },
      ]),
    );

    const architecture: Architecture = {
      platform: config.platform,
      workstreams: loadWorkstreams(
        schema.workstreams,
        folders,
        config.workstreams,
        config,
      ),
      folders: schema.workstreamDirs,
      review: config.review,
      ignore: config.ignore,
      allowUnmatched: config.allowUnmatched,
      checks: schema.definition.checks ?? [],
    };

    const exampleArchitecture: Architecture = {
      ...architecture,
      workstreams: loadWorkstreams(
        schema.workstreams,
        folders,
        config.workstreams,
        {
          ...config,
          modules: defaults.modules,
          acceptance: defaults.acceptance,
          integration: defaults.integration,
          unit: defaults.unit,
          e2e: defaults.e2e,
          productSpecs: defaults.productSpecs,
          entry: defaults.entry,
        },
      ),
    };

    return { product, schema, defaults, config, architecture, exampleArchitecture };
  };

  let project: Awaited<ReturnType<typeof loadProject>> | undefined;

  const active = () => {
    if (project) return project;

    throw new EngineeringException("The project has not been initialized", { cause: PROJECT_ROOT });
  };

  const architectureView = (key: "architecture" | "exampleArchitecture"): Architecture => ({
    get platform() { return active()[key].platform; },
    get workstreams() { return active()[key].workstreams; },
    get folders() { return active()[key].folders; },
    get review() { return active()[key].review; },
    get ignore() { return active()[key].ignore; },
    get allowUnmatched() { return active()[key].allowUnmatched; },
    get checks() { return active()[key].checks; },
  });

  const initialize = async (): Promise<void> => {
    const loaded = await loadProject();
    const { schema } = loaded;

    Object.assign(WORKSTREAM_DIRS, schema.workstreamDirs);
    RUBRICS.splice(0, RUBRICS.length, ...schema.rubrics);

    EXAMPLE_FILES.splice(
      0,
      EXAMPLE_FILES.length,
      ...[...new Set([
        ...Object.values(WORKSTREAM_DIRS).flatMap((dir) => globSync(join(dir, "*.examples.md"))),
        ...Object.values(schema.workstreams).flatMap(({ examples }) => examples ?? []),
      ])].sort(),
    );

    project = loaded;
  };

  return {
    get product() { return active().product; },
    get schema() { return active().schema; },
    WORKSTREAM_DIRS,
    RUBRICS,
    EXAMPLE_FILES,
    get DEFAULTS() { return active().defaults; },
    get config() { return active().config; },
    architecture: architectureView("architecture"),
    exampleArchitecture: architectureView("exampleArchitecture"),
    initialize,
  };
}

const schemaFiles = (schema: CatalogSchema): Record<string, string> => {
  const definition = schema.definition;

  const knows = [
    `Workstreams a task may name: ${definition.workstreams.map((workstream) => `\`${workstream}\``).join(", ")}.`,
    schema.questions.trim(),
  ].join("\n\n");

  return {
    "schema.yaml": stringify(
      {
        name: definition.name,
        version: 1,
        description: definition.description,
        artifacts: definition.artifacts.map(({ decides, ...artifact }) => ({
          ...artifact,
          instruction: `${[artifact.instruction.trim(), ...(decides ? [knows] : [])].join("\n\n")}\n`,
        })),
        apply: { ...definition.apply, instruction: `${definition.apply.instruction.trim()}\n` },
      },
      { lineWidth: 0 },
    ),
    ...Object.fromEntries(
      Object.entries(schema.templates).map(([name, text]) => [
        `templates/${name}`,
        text,
      ]),
    ),
  };
};

const emitSchema = (schema: CatalogSchema, dir: string): string[] => {
  const files = schemaFiles(schema);

  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }

  return Object.keys(files);
};

const productsOf = (
  text: string,
  defaultSchema: () => string,
): Record<string, ProductEntry> =>
  Object.fromEntries(
    text.split(",").map((item) => {
      const match = /^(\S+)(?: at (\S+))?(?:(?: with (?:the schema )?(\S+))| (marked legacy))?$/.exec(
        item.trim(),
      );

      if (!match) throw new EngineeringException(`not a product: ${item}`, { cause: `not a product: ${item}` });

      const root = match[2] ?? `apps/${match[1]}`;

      return [match[1]!, match[4] ? { root, legacy: true } : { root, schema: match[3] ?? defaultSchema() }];
    }),
  );

export class CatalogAdapter<Validator> implements CatalogAdapterInterface {
  static declareProducts(root: string, declarations: string): void {
    const products = productsOf(declarations, () => {
      const config = join(root, HarnessAdapter.paths.configuration);

      try {
        return DefaultSchemaResponseSchema.parse(parse(readFileSync(config, "utf8"))).schema;
      } catch (cause) {
        throw new EngineeringException(`Unable to read the default schema from ${config}`, { cause });
      }
    });

    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, "factory.config.ts"), `export default ${JSON.stringify({ products })};\n`);
  }

  async listProcesses(active?: string[]): Promise<ProcessResponse[]> {
    const available = this.schema.schemaNames();

    try {
      const records = await Promise.all((active ?? available).filter((name) => available.includes(name)).map(async (name) => {
        const definition = await this.schema.loadDefinition(name);

        return {
          id: name,
          name,
          base: definition.core,
          description: definition.description,
          pilot: definition.spike?.workstream,
          workCenters: definition.workstreams.map((id) => ({
            id, waitsFor: definition.defaults.workstreams?.[id]?.dependsOn ?? [], parts: [],
          })),
        };
      }));

      return ProcessResponseSchema.array().parse(records);
    } catch (cause) {
      throw new EngineeringException("The process definitions could not be loaded", { cause });
    }
  }

  readonly schema: ReturnType<typeof createProcessCatalog<Validator>>;
  readonly products: ReturnType<typeof createProductCatalog>;
  readonly project: ReturnType<typeof createActiveProject<Validator>>;
  readonly schemaFiles = schemaFiles;
  readonly emitSchema = emitSchema;

  /** What a change made with the schema `name` is validated against: in one of several products, the workstreams of each, after its name. */
  loadValidationProcess = async (root: string, name: string, named: string[] = []) => {
    const [{ definition, validator }, config] = await Promise.all([
      this.schema.loadSchema(name),
      this.products.readProjectConfig(root),
    ]);

    const declared = config?.products ?? {};

    const builds = named.length > 1
      ? await Promise.all([...new Set(named)].flatMap((product) => {
        const entry = declared[product];

        // One the project does not declare, or a legacy one, is what validation reports.
        return entry && !isLegacy(entry) ? [this.productPart(product, entry, config)] : [];
      }))
      : [{ line: undefined, runs: undefined, workstreams: definition.workstreams, spikes: [definition.spike?.workstream ?? []].flat() }];

    return {
      validator,
      topology: await this.topologyOf(root, name, named),
      artifacts: definition.artifacts.map(({ generates }) => generates),
      records: definition.records.map(({ generates }) => generates),
      workstreams: builds.flatMap(({ workstreams }) => workstreams),
      spikes: builds.flatMap(({ spikes }) => spikes),
      products: Object.fromEntries(Object.entries(declared).map(([name, entry]) => [name, {
        root: entry.root,
        ...(isLegacy(entry) ? { legacy: true } : { schema: entry.schema }),
        runs: builds.find(({ line }) => line === name)?.runs,
      }])),
    };
  };

  /** The workstreams each one of a change waits for, as the project leaves them, each named after its product when the change builds several. */
  topologyOf = async (root: string, name: string, named: string[] = []): Promise<Record<string, string[]>> => {
    const config = await this.products.readProjectConfig(root);
    const crosses = named.length > 1;

    const parts = await Promise.all((named.length ? [...new Set(named)] : [undefined]).map(async (line) => {
      const entry = line === undefined ? undefined : config?.products?.[line];
      // One the project does not declare, or a legacy one, is what validation reports.
      if (crosses && (!entry || isLegacy(entry))) return [];

      const { workstreams, defaults } = await this.schema.loadDefinition(crosses && entry && !isLegacy(entry) ? entry.schema : name);
      if (!workstreams.length) return [];

      // A change that names none of several products is read with the defaults of its schema.
      const known = entry ? !isLegacy(entry) : line === undefined && !config?.products;
      const configured = known ? (await this.products.productOf(root, line)).config.workstreams : defaults.workstreams;
      const idOf = (workstream: string) => new WorkCenterValueObject({ line: crosses ? line : undefined, workstream }).id;

      return workstreams.map((workstream) => [idOf(workstream), (configured?.[workstream]?.dependsOn ?? []).map(idOf)] as const);
    }));

    return Object.fromEntries(parts.flat());
  };

  /** What a product brings to a change of several: its workstreams after its name and whether it runs, which is having an entry that starts it. */
  private async productPart(line: string, entry: Exclude<ProductEntry, LegacyProductEntry>, project: ProjectConfig | undefined) {
    const { workstreams, spike, defaults } = await this.schema.loadDefinition(entry.schema);
    const idOf = (workstream: string) => new WorkCenterValueObject({ line, workstream }).id;

    return {
      line,
      runs: this.products.resolveProduct(defaults, project, line, entry).entry.length > 0,
      workstreams: workstreams.map(idOf),
      spikes: spike ? [idOf(spike.workstream)] : [],
    };
  }

  constructor(
    packageRoot: string,
    projectRoot: string,
    sourceExt: string,
    environment: () => Record<string, string | undefined>,
    resolveConfig: ProductConfiguration,
    loadModule: (specifier: string) => Promise<unknown>,
    loadWorkstreams: BuildWorkstreams,
    validatorModule: { parse(input: unknown): { default: Validator } },
  ) {
    this.schema = createProcessCatalog(packageRoot, sourceExt, loadModule, validatorModule);
    this.products = createProductCatalog(packageRoot, this.schema, environment, resolveConfig, loadModule);

    this.project = createActiveProject(
      projectRoot,
      sourceExt,
      { loadHolder: this.schema.loadHolder, currentProduct: this.products.currentProduct },
      loadWorkstreams,
    );
  }
}
