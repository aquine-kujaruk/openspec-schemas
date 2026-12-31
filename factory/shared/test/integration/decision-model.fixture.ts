import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

/** What the thread of the model receives: where it counts the requests. */
type ModelData = { decisionModelRequests: Int32Array };

const REFUSED_KEY = "refused";
/** With it the model says no to what a review asks of a file, so the review raises no warning; a plan is judged as with any key. */
const NO_WARNING_KEY = "no-warning";
const ASKS_FOR_A_WARNING = "Consider only the file ";

/** The one question whose yes is a fault: whether a task waits for the real code of another phase. */
const ASKS_FOR_A_FAULT = "another phase has written its real code";

const data = isMainThread ? undefined : (workerData as Partial<ModelData> | null);

if (data?.decisionModelRequests) serve(data as ModelData);

function serve({ decisionModelRequests: requests }: ModelData): void {
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));

    request.on("end", () => {
      Atomics.add(requests, 0, 1);
      const refused = request.headers.authorization === `Bearer ${REFUSED_KEY}`;
      const warnsNothing = request.headers.authorization === `Bearer ${NO_WARNING_KEY}`;
      const { questions } = JSON.parse(body) as { questions: Record<string, { instructions: string }> };

      const answers = Object.fromEntries(Object.entries(questions).map(([name, { instructions }]) =>
        [name, { type: "noul", noul: (warnsNothing && instructions.startsWith(ASKS_FOR_A_WARNING)) || instructions.includes(ASKS_FOR_A_FAULT) ? 0.05 : 0.95 }]));

      response.writeHead(refused ? 401 : 200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(refused ? { error: { type: "authentication_error", message: "Invalid credential" } } : { answers }));
    });
  });

  server.listen(0, "127.0.0.1", () => parentPort!.postMessage((server.address() as AddressInfo).port));
}

/**
 * A decision model on this machine: it finds no fault in any plan, and answers 401 to the key `refused`. It serves from a thread of
 * its own, so a test that waits for the command to end still gets its answers. `environment` points the command at it, and
 * `withNoWarning` does so with the key that makes a review raise no warning.
 */
export async function startDecisionModel() {
  const requests = new Int32Array(new SharedArrayBuffer(4));
  const worker = new Worker(new URL(import.meta.url), { workerData: { decisionModelRequests: requests } satisfies ModelData });
  const [port] = (await once(worker, "message")) as [number];
  worker.unref();
  const endpoint = `http://127.0.0.1:${port}/`;

  return {
    endpoint,
    environment: { OPEN_CODE_API_KEY: "a-test-key", FACTORY_DECISIONS_ENDPOINT: endpoint },
    withNoWarning: { OPEN_CODE_API_KEY: NO_WARNING_KEY, FACTORY_DECISIONS_ENDPOINT: endpoint },
    asked: () => Atomics.load(requests, 0),
    stop: async () => void (await worker.terminate()),
  };
}
