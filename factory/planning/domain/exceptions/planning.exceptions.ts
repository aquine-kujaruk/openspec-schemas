import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions.ts";

export class PlanningException extends DomainException {}

export class NotValidatable extends PlanningException {}

export class JudgementUnanswered extends PlanningException {}

export class PhaseUnknown extends PlanningException {}
