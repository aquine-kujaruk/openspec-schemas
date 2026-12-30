export interface FileSystemAdapterInterface extends Pick<typeof import("node:fs"),
  "appendFileSync" |
  "closeSync" |
  "copyFileSync" |
  "cpSync" |
  "existsSync" |
  "globSync" |
  "lstatSync" |
  "mkdirSync" |
  "mkdtempSync" |
  "openSync" |
  "readFileSync" |
  "readdirSync" |
  "readlinkSync" |
  "realpathSync" |
  "renameSync" |
  "rmSync" |
  "statSync" |
  "symlinkSync" |
  "unlinkSync" |
  "writeFileSync"
> {}
