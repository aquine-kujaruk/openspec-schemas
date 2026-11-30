# framework

### Decision: controllers-only-translate · A controller returns a result; one transport file speaks the transport

@origin:2026-11-30-controllers-only-translate @applies:framework @enforced:controller-returns-a-result,controller-holds-no-wiring,transport-translates-results @by:person

A controller SHALL receive a plain request, compose its module from its classes and return a `ControllerResult`. Exactly one file per transport SHALL read the transport into requests and turn results into its answers, mapping each failure kind to its exit code or status.

**Why** Ports, module-level wiring and composition files around every controller added glue the person's Lambda backends never needed, and spread transport details over every context (capture 20261129-120647).
