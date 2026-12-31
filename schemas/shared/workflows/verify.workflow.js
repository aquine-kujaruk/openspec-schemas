export const meta = {
  name: 'factory-verify',
  description: 'Verifies a built change: a finder per family of fault, refuters for what they find, one walker for the real app, and the verdict of the command',
  whenToUse: 'Started by the verify skill with { change }',
  phases: [{ title: 'Judge' }, { title: 'Find' }, { title: 'Walk' }, { title: 'Refute' }],
}

// Times one family is asked in a round: the four passes the command admits, each once more for the cells it left open.
const ASKS = 8
// Findings one refuter judges.
const BATCH = 8
const ROUNDS = 10

const text = { type: 'string' }
const number = { type: 'number' }
const flag = { type: 'boolean' }
const list = (items) => ({ type: 'array', items })
const record = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required })

const FINDING = record({
  finding: text, family: text, cell: text, file: text, line: number, expected: record({ path: text, quote: text }), observed: text,
  round: number, pass: number, verdict: { enum: ['not judged', 'stands', 'refuted'] }, reason: text, proof: text,
}, ['finding', 'cell', 'expected', 'observed', 'verdict'])
const CHECKPOINT = record({
  name: text, kind: text, state: text, kept: flag, commit: text, note: text, waitsFor: list(text), moved: list(text),
  open: number, standing: number, findings: list(FINDING), families: list(text), mayRun: flag,
}, ['name', 'kind', 'state', 'open', 'findings', 'mayRun'])
const RAISED = record({ names: text, phase: number, findings: list(record({ finding: text, says: text, file: text }, ['finding', 'says'])) }, ['names', 'findings'])
// Without a verdict, what the command refused: a checkpoint badly declared.
const VERDICT = record({
  change: text, verdict: { enum: ['verified', 'not verified'] }, checkpoints: list(CHECKPOINT), raised: list(RAISED), evidence: text,
  refused: list(record({ checkpoint: text, fault: text, repair: text })),
}, [])
const FAMILIES = record({ families: list(record({ family: text, open: number, parts: number })), refused: text }, [])
const TAKEN = record({ taken: number, open: number })

const { change } = args

const factory = (command, schema, phase) =>
  agent(`pnpm exec factory ${command}`, { agentType: 'factory-step', schema, phase, label: command })

const inspect = (...options) => factory(['work-order inspect', change, ...options, '--json'].join(' '), VERDICT, 'Judge')
const answers = (checkpoint) => `pnpm exec factory checkpoint answer ${change} ${checkpoint} --from -`

const familiesOf = async ({ name, title }) =>
  (await factory(`checkpoint brief ${change} ${name} --json`, FAMILIES, title))?.families ?? []

const unjudged = ({ findings }) => findings.filter(({ verdict }) => verdict === 'not judged')

// A checkpoint that closed as failed in this run opens its cells for the round after the repair, which is not this one.
const closed = new Set()
const leftIn = ({ checkpoints }) => checkpoints
  .filter(({ name, state, mayRun, open, findings }) => mayRun && !(state === 'failed' && closed.has(name)) && (open > 0 || unjudged({ findings }).length > 0))

/** One family until the command shows no open cell, or until an ask hands in nothing. */
const askFamily = async (checkpoint, { family, open, parts }) => {
  const { name, kind, title } = checkpoint
  const walks = kind === 'walk'
  let left = { open, parts }

  for (let ask = 1; ask <= ASKS && left.open > 0; ask++) {
    // The walker drives the one real app, so it takes one part at a time: once answered, the next is the first again.
    const asked = Array.from({ length: walks ? 1 : left.parts }, (_, index) => index + 1)
    const handed = await parallel(asked.map((part) => () => agent(
      [change, `pnpm exec factory checkpoint brief ${change} ${name} --family ${family} --part ${part}`, answers(name)].join('\n'),
      { agentType: walks ? 'factory-walker' : 'factory-finder', schema: TAKEN, phase: title, label: `${name}: ${family} ${part}` },
    )))
    if (!handed.some((answer) => answer?.taken > 0)) return

    left = (await familiesOf(checkpoint)).find((each) => each.family === family) ?? { open: 0 }
  }
}

const find = async (checkpoints) => {
  const inspections = checkpoints.map((checkpoint) => ({ ...checkpoint, title: checkpoint.kind === 'walk' ? 'Walk' : 'Find' }))
  const briefed = await parallel(inspections.map((checkpoint) => () => familiesOf(checkpoint)))

  await parallel(inspections.flatMap((checkpoint, index) => {
    const families = briefed[index] ?? []
    if (checkpoint.kind !== 'walk') return families.map((family) => () => askFamily(checkpoint, family))

    return [async () => {
      for (const family of families) await askFamily(checkpoint, family)
    }]
  }))
}

const refute = (checkpoints) => parallel(checkpoints.flatMap((checkpoint) => {
  const findings = unjudged(checkpoint)
  const batches = Array.from({ length: Math.ceil(findings.length / BATCH) }, (_, index) => findings.slice(index * BATCH, (index + 1) * BATCH))

  return batches.map((batch, index) => () => agent(
    [change, answers(checkpoint.name), '', 'The findings to judge:', ...batch.map((finding) => JSON.stringify(finding))].join('\n'),
    { agentType: 'factory-refuter', schema: TAKEN, phase: 'Refute', label: `${checkpoint.name}: batch ${index + 1}` },
  ))
}))

const stopped = (reason, more = {}) => ({ state: 'stopped', change, reason, ...more })

let before
for (let round = 1; ; round++) {
  const verdict = await inspect()
  if (verdict?.refused?.length) return stopped(verdict.refused.map(({ checkpoint, fault, repair }) => `${checkpoint}: ${fault}; ${repair}`).join('\n'))
  if (!verdict?.checkpoints) return stopped('work-order inspect gave no verdict')
  for (const { name, state, open } of verdict.checkpoints) if (state === 'failed' && open === 0) closed.add(name)

  const left = leftIn(verdict)
  if (!left.length) return verdict

  const open = left.map((checkpoint) => ({ checkpoint: checkpoint.name, open: checkpoint.open, unjudged: unjudged(checkpoint).map(({ finding }) => finding) }))
  const now = JSON.stringify(open)
  if (now === before) return stopped('a round moved nothing', { left: open, verdict })
  if (round > ROUNDS) return stopped(`${ROUNDS} rounds`, { left: open, verdict })
  before = now

  const inspected = left.filter((checkpoint) => checkpoint.open > 0)
  if (inspected.length) await find(inspected)
  // What the finders raised has its name from the command.
  const found = inspected.length ? await inspect('--check') : verdict
  if (found?.checkpoints) await refute(leftIn(found))
}
