// Synced by feat2test. Matching step implementations are preserved.

export function createSteps() {
  return {
    // Context
    checkpointWithThreeCells(): void {
      throw new Error('PENDING: checkpointWithThreeCells')
    },
    checkpointWithOneFinding(): void {
      throw new Error('PENDING: checkpointWithOneFinding')
    },
    checkpointAllRefuted(): void {
      throw new Error('PENDING: checkpointAllRefuted')
    },
    passesRaised(raised: string): void {
      throw new Error('PENDING: passesRaised')
    },

    // Action
    inspectorHandsIn(handed: string): void {
      throw new Error('PENDING: inspectorHandsIn')
    },
    inspectorHandsInVerdict(verdict: string, given: string): void {
      throw new Error('PENDING: inspectorHandsInVerdict')
    },
    verifyChange(): void {
      throw new Error('PENDING: verifyChange')
    },

    // Outcome
    handingIs(taken: string): void {
      throw new Error('PENDING: handingIs')
    },
    cellsStayOpen(open: string): void {
      throw new Error('PENDING: cellsStayOpen')
    },
    findingCountsAs(counts: string): void {
      throw new Error('PENDING: findingCountsAs')
    },
    familyIs(done: string): void {
      throw new Error('PENDING: familyIs')
    },
    checkpointReportedAs(state: string): void {
      throw new Error('PENDING: checkpointReportedAs')
    },
  }
}
