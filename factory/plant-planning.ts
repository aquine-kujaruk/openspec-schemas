import { AssessWorkOrderUseCase } from "./planning/application/use-cases/assess-work-order.use-case.ts";
import { RecordFeedbackUseCase } from "./planning/application/use-cases/record-feedback.use-case.ts";
import { PlanningController } from "./planning/framework/controllers/planning.controller.ts";
import { ValidateSaga } from "./planning/framework/sagas/validate.saga.ts";
import { DecisionJudgeAdapter } from "./planning/infrastructure/adapters/decision-judge.adapter.ts";
import { FeedbackRepositoryImplementation } from "./planning/infrastructure/repository-implementations/feedback.repository-implementation.ts";
import { WorkOrderAssessmentRepositoryImplementation } from "./planning/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import { NotValidatable } from "./planning/domain/exceptions/planning.exceptions.ts";
import { LinkedPlanAdapter } from "./planning/infrastructure/adapters/linked-plan.adapter.ts";
import { PROJECT_ROOT } from "./shared/infrastructure/adapters/process.adapter.ts";
import { DEFAULTS as REVIEW_DEFAULTS } from "./shared/domain/schemas/review.schema.ts";
import { documents, loadValidationProcess, products, schema } from "./plant.ts";

const assessment = new AssessWorkOrderUseCase(
  new WorkOrderAssessmentRepositoryImplementation(
    documents, DecisionJudgeAdapter.forProject(products, REVIEW_DEFAULTS), LinkedPlanAdapter.forProject(products),
  ),
);

const validation = new ValidateSaga({
  async processOf(root, name) {
    const process = assessment.processName(root, name, schema.schemaNames());

    return loadValidationProcess(root, process, documents.readChange(root, name)?.products);
  },
  validate: assessment.execute.bind(assessment),
});

export const assess = validation.execute.bind(validation);

const feedback = new RecordFeedbackUseCase(new FeedbackRepositoryImplementation(documents));
export const recordFeedback = feedback.execute.bind(feedback);

export async function knownOrder(root: string, name: string) {
  try {
    return await assess(root, name);
  } catch (failure) {
    if (failure instanceof NotValidatable) return null;

    throw failure;
  }
}

export async function findings(name: string) {
  try {
    return (await assess(PROJECT_ROOT, name)).findings;
  } catch (failure) {
    if (failure instanceof NotValidatable) return [{ rule: "not-validatable", message: failure.message }];

    throw failure;
  }
}

/** Archives a change in GitHub under the name `origin` and gives its issues and the address of its plan; null in a folder project. With `moving`, it is already in the archive of the folder. */
export async function publishArchived(root: string, name: string, origin: string, moving = false): Promise<{ issues: number[]; url: string } | null> {
  const request = { command: "artifact publish", args: [name, origin], input: {}, workingDirectory: root };
  const { data } = moving ? await PlanningController.moveArchived(request) : await PlanningController.publishArchived(request);

  return data ?? null;
}
