import { z } from "zod";

export const GitAction = { Commit: "commit", Push: "push" } as const;

/** What an agent may not write in a commit: a trailer of the factory, or an option that skips the hooks of the project. */
export const CommitBreach = { Trailer: "trailer", Hooks: "hooks" } as const;

const CommitBreachesSchema = z.array(z.enum(CommitBreach));

export const IncomingFileSchema = z.object({
  /** Project-relative path of a file the command would commit or push. */
  path: z.string(),
  /** The command adds it by force although the ignore rules match it. */
  forced: z.boolean(),
  /** The history already holds it: the command changes or deletes it, and it is never judged. */
  tracked: z.boolean(),
});

export type IncomingFileParams = z.infer<typeof IncomingFileSchema>;

export const CommitPlacesSchema = z.object({
  scratch: z.array(z.string()),
  standard: z.array(z.string()),
  committable: z.array(z.object({ name: z.string(), paths: z.array(z.string()) })),
});

export type CommitPlacesParams = z.infer<typeof CommitPlacesSchema>;

const GitAdditionSchema = z.object({
  /** The arguments of one `git add` or `git stage`. */
  args: z.array(z.string()),
  /** The directory it runs in, relative to the hook's working directory; absent for that directory itself. */
  directory: z.string().optional(),
});

export type GitAdditionParams = z.infer<typeof GitAdditionSchema>;

export const GitCommandSchema = z.object({
  actions: z.array(z.enum(GitAction)),
  breaches: CommitBreachesSchema,
  additions: z.array(GitAdditionSchema),
  pushed: z.array(z.string()),
  directory: z.string().optional(),
  uncertain: z.boolean(),
  unreadable: z.string().optional(),
  aliases: z.array(z.string()),
});

export type GitCommandParams = z.infer<typeof GitCommandSchema>;

const ShellWordSchema = z.object({
  text: z.string(),
  /** Part of it is a variable or a substitution, so its value is known only when the shell runs it. */
  dynamic: z.boolean(),
});

export type ShellWordParams = z.infer<typeof ShellWordSchema>;

const ShellCommandSchema = z.object({
  words: z.array(ShellWordSchema),
  /** The bodies of its here-documents; `expands` when the delimiter is unquoted, so substitutions in the body run. */
  heredocs: z.array(z.object({ body: z.string(), expands: z.boolean() })),
  /** The scripts of the `$(…)` and backtick substitutions in its words, each run in a subshell. */
  substitutions: z.array(z.string()),
  /** Subshells `(` opened before it. */
  opens: z.number().int(),
  /** Subshells `)` closed after it. */
  closes: z.number().int(),
});

export type ShellCommandParams = z.infer<typeof ShellCommandSchema>;

const ShellPlaceSchema = z.object({
  /** Where a command runs, relative to the hook's working directory; absent for that directory itself. */
  directory: z.string().optional(),
  /** Why the place is unknown, when a `cd` or `git -C` names it through a variable or a substitution. */
  unknown: z.string().optional(),
});

export type ShellPlaceParams = z.infer<typeof ShellPlaceSchema>;

const GitReadingSchema = z.object({
  actions: z.array(z.enum(GitAction)),
  breaches: CommitBreachesSchema,
  additions: z.array(GitAdditionSchema),
  pushed: z.array(z.string()),
  /** Where each commit and push of the command runs. */
  places: z.array(ShellPlaceSchema),
  uncertain: z.boolean(),
  aliases: z.array(z.string()),
});

export type GitReadingParams = z.infer<typeof GitReadingSchema>;
