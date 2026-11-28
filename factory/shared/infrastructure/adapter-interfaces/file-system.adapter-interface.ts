export interface FileSystemAdapterInterface extends Pick<typeof import("node:fs"),
  "closeSync" |
  "cpSync" |
  "existsSync" |
  "globSync" |
  "lstatSync" |
  "mkdirSync" |
  "mkdtempSync" |
  "openSync" |
  "readFileSync" |
  "readdirSync" |
  "realpathSync" |
  "renameSync" |
  "rmSync" |
  "statSync" |
  "symlinkSync" |
  "unlinkSync" |
  "writeFileSync"
> {}
