export interface WorkOrderValidationRepositoryInterface {
  readPlan(name: string): Promise<string | null>;
}
