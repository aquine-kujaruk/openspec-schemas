import * as nodeFileSystem from "node:fs";
import type { FileSystemAdapterInterface } from "../adapter-interfaces/file-system.adapter-interface.ts";

export class FileSystemAdapter implements FileSystemAdapterInterface {
  readonly appendFileSync = nodeFileSystem.appendFileSync;
  readonly closeSync = nodeFileSystem.closeSync;
  readonly copyFileSync = nodeFileSystem.copyFileSync;
  readonly cpSync = nodeFileSystem.cpSync;
  readonly existsSync = nodeFileSystem.existsSync;
  readonly globSync = nodeFileSystem.globSync;
  readonly lstatSync = nodeFileSystem.lstatSync;
  readonly mkdirSync = nodeFileSystem.mkdirSync;
  readonly mkdtempSync = nodeFileSystem.mkdtempSync;
  readonly openSync = nodeFileSystem.openSync;
  readonly readFileSync = nodeFileSystem.readFileSync;
  readonly readdirSync = nodeFileSystem.readdirSync;
  readonly readlinkSync = nodeFileSystem.readlinkSync;
  readonly realpathSync = nodeFileSystem.realpathSync;
  readonly renameSync = nodeFileSystem.renameSync;
  readonly rmSync = nodeFileSystem.rmSync;
  readonly statSync = nodeFileSystem.statSync;
  readonly symlinkSync = nodeFileSystem.symlinkSync;
  readonly unlinkSync = nodeFileSystem.unlinkSync;
  readonly writeFileSync = nodeFileSystem.writeFileSync;
}
