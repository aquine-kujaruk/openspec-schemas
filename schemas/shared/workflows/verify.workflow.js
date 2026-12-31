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

// The names of the findings, in ranges, under their verdict.
const FINDINGS = record({ 'not judged': list(text), stands: list(text), refuted: list(text) }, ['not judged'])
const CHECKPOINT = record({
  name: text, kind: text, state: text, kept: flag, commit: text, note: text, waitsFor: list(text), moved: list(text),
  open: number, standing: number, findings: FINDINGS, families: list(text), mayRun: flag,
}, ['name', 'kind', 'state', 'open', 'findings', 'mayRun'])
const RAISED = record({ names: text, phase: number, findings: number }, ['names', 'findings'])
// Without a verdict, what the command refused: a checkpoint badly declared.
const VERDICT = record({
  change: text, verdict: { enum: ['verified', 'not verified'] }, checkpoints: list(CHECKPOINT), raised: list(RAISED), evidence: text,
  refused: list(record({ checkpoint: text, fault: text, repair: text })),
}, [])
const FAMILIES = record({ families: list(record({ family: text, open: number, parts: list(number) })), refused: text }, [])
const TAKEN = record({ taken: number, open: number })
// A walker also says what kept it from trying a step.
const WALKED = record({ ...TAKEN.properties, blocked: text }, TAKEN.required)

const { change } = args

const factory = (command, schema, phase) =>
  agent(`pnpm exec factory ${command}`, { agentType: 'factory-step', schema, phase, label: command })

const inspect = (...options) => factory(['work-order inspect', change, ...options, '--json'].join(' '), VERDICT, 'Judge')
/** All an inspector is told: the change, the command that prints its brief and the one that takes what it hands in. */
const told = (checkpoint, asked) =>
  [change, `pnpm exec factory checkpoint brief ${change} ${checkpoint} ${asked}`, `pnpm exec factory checkpoint answer ${change} ${checkpoint} --from -`].join('\n')

const familiesOf = async ({ name, title }) =>
  (await factory(`checkpoint brief ${change} ${name} --json`, FAMILIES, title))?.families ?? []

/** The findings nobody judged, one by one: the command writes a run of them as `rubric-1..61`. */
const unjudged = ({ findings }) => findings['not judged'].flatMap((named) => {
  const [, family, first, last] = /^(.*)-(\d+)\.\.(\d+)$/.exec(named) ?? []
  if (!family) return [named]

  return Array.from({ length: Number(last) - Number(first) + 1 }, (_, index) => `${family}-${Number(first) + index}`)
})

// A checkpoint that closed as failed in this run opens its cells for the round after the repair, which is not this one.
const closed = new Set()
const leftIn = ({ checkpoints }) => checkpoints
  .filter(({ name, state, mayRun, open, findings }) => mayRun && !(state === 'failed' && closed.has(name)) && (open > 0 || unjudged({ findings }).length > 0))

// What kept the walker from trying its steps, which stay open.
const blocked = new Set()

/** One family until the command shows no open cell, or until an ask hands in nothing. */
const askFamily = async (checkpoint, { family, open, parts }) => {
  const { name, kind, title } = checkpoint
  const walks = kind === 'walk'
  let left = { open, parts }

  for (let ask = 1; ask <= ASKS && left.open > 0; ask++) {
    // The walker drives the one real app, so it takes one part at a time.
    const asked = walks ? left.parts.slice(0, 1) : left.parts
    const handed = await parallel(asked.map((part) => () => agent(
      told(name, `--family ${family} --part ${part}`),
      { agentType: walks ? 'factory-walker' : 'factory-finder', schema: walks ? WALKED : TAKEN, phase: title, label: `${name}: ${family} ${part}` },
    )))
    for (const answer of handed) if (answer?.blocked) blocked.add(answer.blocked)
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
    told(checkpoint.name, batch.map((finding) => `--finding ${finding}`).join(' ')),
    { agentType: 'factory-refuter', schema: TAKEN, phase: 'Refute', label: `${checkpoint.name}: batch ${index + 1}` },
  ))
}))

const stopped = (reason, more = {}) => ({ state: 'stopped', change, reason, ...(blocked.size ? { blocked: [...blocked] } : {}), ...more })

let before
for (let round = 1; ; round++) {
  const verdict = await inspect()
  if (verdict?.refused?.length) return stopped(verdict.refused.map(({ checkpoint, fault, repair }) => `${checkpoint}: ${fault}; ${repair}`).join('\n'))
  if (!verdict?.checkpoints) return stopped('work-order inspect gave no verdict')
  for (const { name, state, open } of verdict.checkpoints) if (state === 'failed' && open === 0) closed.add(name)

  const left = leftIn(verdict)
  if (!left.length) return verdict

  const open = left.map((checkpoint) => ({ checkpoint: checkpoint.name, open: checkpoint.open, unjudged: unjudged(checkpoint) }))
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
