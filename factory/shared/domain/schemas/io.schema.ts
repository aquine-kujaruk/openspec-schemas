import { z } from "zod";

const ArgumentsSchema = z.array(z.string());

export type Terminal = {
  write(line: string): void;
  warn(line: string): void;
  stdin(): string;
};
