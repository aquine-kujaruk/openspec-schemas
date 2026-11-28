import * as fs from "node:fs";
import type { FileSystemAdapterInterface } from "../adapter-interfaces/file-system.adapter-interface.ts";

export class FileSystemAdapter implements FileSystemAdapterInterface {
  readonly closeSync = fs.closeSync;
  readonly cpSync = fs.cpSync;
  readonly existsSync = fs.existsSync;
  readonly globSync = fs.globSync;
  readonly lstatSync = fs.lstatSync;
  readonly mkdirSync = fs.mkdirSync;
  readonly mkdtempSync = fs.mkdtempSync;
  readonly openSync = fs.openSync;
  readonly readFileSync = fs.readFileSync;
  readonly readdirSync = fs.readdirSync;
  readonly realpathSync = fs.realpathSync;
  readonly renameSync = fs.renameSync;
  readonly rmSync = fs.rmSync;
  readonly statSync = fs.statSync;
  readonly symlinkSync = fs.symlinkSync;
  readonly unlinkSync = fs.unlinkSync;
  readonly writeFileSync = fs.writeFileSync;
}

export const fileSystem = new FileSystemAdapter();
