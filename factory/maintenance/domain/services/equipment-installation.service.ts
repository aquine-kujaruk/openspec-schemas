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

  withSection(own: string | undefined, instructions: string[]): string {
    return EquipmentInstallationService.replaced(own, SECTION, instructions.join("\n\n"));
  }

  /** `own` with the scratch section replaced, or appended after the project's lines; never twice. */
  withIgnoreSection(own: string | undefined, entries: string[]): string {
    return EquipmentInstallationService.replaced(own, IGNORE_SECTION, entries.join("\n"));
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

  private static replaced(own: string | undefined, markers: { start: string; end: string }, body: string): string {
    const section = `${markers.start}\n${body}\n${markers.end}`;
    const before = own ?? "";
    const start = before.indexOf(markers.start);
    const end = start === -1 ? -1 : before.indexOf(markers.end, start);

    if (end !== -1) {
      return before.slice(0, start) + section + before.slice(end + markers.end.length);
    }

    return `${before.trim() ? `${before.trimEnd()}\n\n` : ""}${section}\n`;
  }
}
