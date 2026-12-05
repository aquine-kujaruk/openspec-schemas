## ADDED Requirements

### Requirement: A phase that waits on a helper or on the person lets the main agent yield

`@by:agent`

When the main agent declared that the phase being built waits on a helper or on the person, and the checks pass, the gate SHALL allow the main agent to finish instead of directing it to the pending task. The gate SHALL tell it what the phase waits on. A failing check while the person is awaited SHALL be judged as it is with no wait.

#### Scenario Outline: finishing with checks that `<checks>` while the phase waits on `<awaiting>` is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the gate directs the agent to `<instruction>` <!-- gateDirectsTo -->

##### Examples:

  | checks | awaiting   | agentKind | verdict | instruction            |
  | ------ | ---------- | --------- | ------- | ---------------------- |
  | pass   | nothing    | main      | refused | continue phase one     |
  | pass   | a helper   | main      | allowed | waits on a helper      |
  | pass   | the person | main      | allowed | waits on the person    |
  | fail   | the person | main      | refused | fix the reported check |

### Requirement: A failure is reported once while a helper builds the phase

`@by:agent`

While the phase waits on a helper, failing checks SHALL refuse the main agent the first time the gate finds them, and SHALL allow it when the gate already reported the same findings during that wait. A refusal during that wait SHALL NOT count toward handing the change to the person.

#### Scenario Outline: failing checks already reported `<reported>` while a helper builds make finishing `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **AND** the same findings were already reported during the wait: `<reported>` <!-- findingsAlreadyReported -->
- **AND** `<failures>` failed attempt(s) at finishing in a row before this one <!-- failedAttemptsBefore -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** `<failuresAfter>` failed attempt(s) in a row are counted <!-- failedAttemptsCounted -->

##### Examples:

  | checks | awaiting | reported | failures | agentKind | verdict | failuresAfter |
  | ------ | -------- | -------- | -------- | --------- | ------- | ------------- |
  | fail   | a helper | no       | 2        | main      | refused | 2             |
  | fail   | a helper | yes      | 2        | main      | allowed | 2             |

### Requirement: A wait ends when what it waited on is done

`@by:agent`

A wait on a helper SHALL end when a helper finishes with the change's checks passing. A wait on the person SHALL end when the task that was pending when the wait was declared is ticked. Once the wait ends, the gate SHALL direct the main agent to the pending work again.

#### Scenario Outline: after `<event>`, the main agent finishing is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **AND** since then `<event>` <!-- awaitedEventHappened -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | checks | awaiting   | event                                 | agentKind | verdict |
  | ------ | ---------- | ------------------------------------- | --------- | ------- |
  | pass   | a helper   | nothing                               | main      | allowed |
  | pass   | a helper   | a helper finished with checks passing | main      | refused |
  | pass   | the person | nothing                               | main      | allowed |
  | pass   | the person | the awaited task was ticked           | main      | refused |

### Requirement: The gate holds only the session that started the stage

`@by:agent`

When the stage of a change records the session that started it, the gate SHALL judge that change only for an agent of that session, and SHALL leave it out for any other session. A change whose stage records no session SHALL be judged for every session.

#### Scenario Outline: a stage started by `<owner>` holds the session `<session>`: `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** its stage was started by `<owner>` <!-- stageStartedBy -->
- **AND** the finishing agent belongs to `<session>` <!-- sessionFinishing -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | checks | owner       | session     | agentKind | verdict |
  | ------ | ----------- | ----------- | --------- | ------- |
  | pass   | session s-1 | session s-1 | main      | refused |
  | pass   | session s-1 | session s-2 | main      | allowed |
  | pass   | nobody      | session s-2 | main      | refused |
  | fail   | session s-1 | session s-2 | helper    | allowed |
