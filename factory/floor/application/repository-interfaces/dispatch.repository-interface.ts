export interface DispatchRepositoryInterface {
  resolveCheckout(path: string): string;
  runDispatchCommand(command: string, root: string): Promise<number | null>;
}
