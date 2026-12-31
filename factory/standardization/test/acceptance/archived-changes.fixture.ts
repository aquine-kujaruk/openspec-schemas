/** The names a scenario lists; `none` is no name. */
export const namesIn = (list: string): string[] => list === "none" ? [] : list.split(", ");
