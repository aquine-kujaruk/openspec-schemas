export const SECTION = { start: "<!-- apm:start -->", end: "<!-- apm:end -->" };
const IGNORE_SECTION = { start: "# factory:start", end: "# factory:end" };

type PinLock = {
  importers?: Record<string, { devDependencies?: Record<string, { version: string }> }>;
  packages?: Record<string, { version?: string }>;
};

export class EquipmentInstallationService {
  pinnedVersion(command: string, manifest: { devDependencies?: Record<string, string> }, lock: PinLock): string | undefined {
    if (!manifest.devDependencies?.[command]) return undefined;
    // pnpm can append the peers it resolved to a tarball name.
    const resolved = lock.importers?.["."]?.devDependencies?.[command]?.version?.replace(/\(.*\)$/, "");

    return resolved ? (lock.packages?.[`${command}@${resolved}`]?.version ?? resolved) : undefined;
  }

  /** `own` without the marked section, or undefined when the section was all it held. */
  withoutSection(own: string): string | undefined {
    const start = own.indexOf(SECTION.start);
    const end = start === -1 ? -1 : own.indexOf(SECTION.end, start);
    if (end === -1) return own.trim() ? own : undefined;

    const before = own.slice(0, start).trimEnd();
    const after = own.slice(end + SECTION.end.length).trim();
    const kept = [before, after].filter(Boolean).join("\n\n");

    return this.withoutSection(kept && `${kept}\n`);
  }

  /** `own` with the scratch section replaced, or appended after the project's lines; never twice. */
  withIgnoreSection(own: string | undefined, entries: string[]): string {
    const section = `${IGNORE_SECTION.start}\n${entries.join("\n")}\n${IGNORE_SECTION.end}`;
    const before = own ?? "";
    const start = before.indexOf(IGNORE_SECTION.start);
    const end = start === -1 ? -1 : before.indexOf(IGNORE_SECTION.end, start);

    if (end !== -1)
      return before.slice(0, start) + section + before.slice(end + IGNORE_SECTION.end.length);

    return `${before.trim() ? `${before.trimEnd()}\n\n` : ""}${section}\n`;
  }

  /** The entries between the markers, or undefined when `own` holds no section. */
  ignoreSectionOf(own: string | undefined): string[] | undefined {
    const before = own ?? "";
    const start = before.indexOf(IGNORE_SECTION.start);
    const end = start === -1 ? -1 : before.indexOf(IGNORE_SECTION.end, start);
    if (end === -1) return undefined;

    return before.slice(start + IGNORE_SECTION.start.length, end)
      .split("\n").map((line) => line.trim()).filter(Boolean);
  }
}
