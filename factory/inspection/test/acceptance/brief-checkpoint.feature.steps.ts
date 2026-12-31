// Synced by feat2test. Matching step implementations are preserved.

export function createSteps() {
  return {
    // Context
    builtChangeWithUnits(): void {
      throw new Error('PENDING: builtChangeWithUnits')
    },
    familyAsksOver(family: string, questions: string, units: string): void {
      throw new Error('PENDING: familyAsksOver')
    },
    firstCheckpointsHold(): void {
      throw new Error('PENDING: firstCheckpointsHold')
    },
    certificatesCheckpointIs(state: string): void {
      throw new Error('PENDING: certificatesCheckpointIs')
    },
    familyWithOpenCells(cells: string): void {
      throw new Error('PENDING: familyWithOpenCells')
    },
    roundOneClosedWith(closed: string): void {
      throw new Error('PENDING: roundOneClosedWith')
    },
    editSince(edit: string): void {
      throw new Error('PENDING: editSince')
    },

    // Action
    briefCheckpoint(): void {
      throw new Error('PENDING: briefCheckpoint')
    },
    askBriefOf(asked: string): void {
      throw new Error('PENDING: askBriefOf')
    },
    askBriefOfSpecGap(): void {
      throw new Error('PENDING: askBriefOfSpecGap')
    },
    askBriefWithNoPart(): void {
      throw new Error('PENDING: askBriefWithNoPart')
    },
    askBriefOfInterleaving(): void {
      throw new Error('PENDING: askBriefOfInterleaving')
    },

    // Outcome
    briefHoldsCells(cells: string): void {
      throw new Error('PENDING: briefHoldsCells')
    },
    briefAnswerIs(answer: string): void {
      throw new Error('PENDING: briefAnswerIs')
    },
    briefSaysParts(parts: string): void {
      throw new Error('PENDING: briefSaysParts')
    },
    briefHoldsOpenCells(open: string): void {
      throw new Error('PENDING: briefHoldsOpenCells')
    },
    briefListsFound(found: string): void {
      throw new Error('PENDING: briefListsFound')
    },
  }
}
