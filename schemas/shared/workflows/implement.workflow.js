export const meta = {
  name: 'factory-implement',
  description: 'Builds every pending phase of an approved change: one builder and one checkout per phase',
  whenToUse: 'Started by the implement skill with { change } and, when the order names them, { models }',
  phases: [{ title: 'Open' }, { title: 'Build' }, { title: 'Certify' }],
}

// Builders one phase gets before the build stops, and times one closed phase is opened again.
const LAUNCHES = 2
const REPAIRS = 2
const ROUNDS = 40

const text = { type: 'string' }
const number = { type: 'number' }
const list = (items) => ({ type: 'array', items })
const record = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required })

const CHECKOUT = record(
  { phase: number, title: text, agentType: text, checkout: text, branch: text, repair: { type: 'boolean' }, product: text, workstream: text, model: text },
  ['phase', 'title', 'agentType', 'checkout'],
)
const OPENING = record({
  state: { enum: ['opened', 'not certified', 'built', 'refused'] }, change: text,
  open: list(CHECKOUT), waiting: list(number), lacking: list(record({ phase: number, zones: list(text) })), findings: list(text),
}, ['state'])
const MERGING = record({
  state: { enum: ['merged', 'not closed', 'not certified', 'conflict', 'refused'] }, phase: number, commit: text, findings: list(text),
}, ['state'])
const CERTIFIED = record({ certified: { type: 'boolean' } })
const DROPPING = record({
  change: text, putAway: list(record({ phase: number, branch: text, kept: { type: 'boolean' } })), raised: number,
}, ['putAway'])

const { change } = args
// What the order names: a phase by its number, a workstream alone or after its product, step or default.
const ordered = args.models ?? {}
const entries = Object.entries(ordered).map(([key, model]) => `${key}=${model}`).join(',')
const on = (model) => (model ? { model } : {})
const open = (phase) => ['stage open', change, ...(phase === undefined ? [] : [phase]), ...(entries ? ['--models', entries] : []), '--json'].join(' ')
const built = []
const repairs = {}

const factory = (command, schema, title) =>
  agent(`pnpm exec factory ${command}`, { agentType: 'factory-step', ...on(ordered.step), schema, phase: title, label: command })

const stopped = (reason, more = {}) => ({ state: 'stopped', change, reason, built, ...more })

const stop = async (phase, reason) =>
  stopped(reason, { phase, dropped: await factory(`stage drop ${change} --raise ${phase} --json`, DROPPING, 'Open') })

const prompt = (stage, findings) =>
  [change, stage.phase, stage.checkout, ...(findings.length ? ['', 'The close of this phase was refused:', ...findings] : [])].join('\n')

const build = async (stage, lacking = []) => {
  let merging
  let findings = lacking
  for (let launch = 1; launch <= LAUNCHES; launch++) {
    await agent(prompt(stage, findings), { agentType: stage.agentType, ...on(stage.model), phase: 'Build', label: `phase ${stage.phase}: ${stage.title}` })
    merging = await factory(`stage merge ${change} ${stage.phase} --json`, MERGING, 'Build')
    if (!merging || !['not closed', 'not certified'].includes(merging.state)) break
    findings = merging.findings ?? []
  }
  return merging
}

for (let round = 1; round <= ROUNDS; round++) {
  const opening = await factory(open(), OPENING, 'Open')
  if (!opening) return stopped('stage open gave no answer')
  if (opening.state === 'built') return { state: 'built', change, built }
  if (opening.state === 'refused') return stopped((opening.findings ?? []).join('\n'))

  const opened = (opening.open ?? []).map((stage) => ({ stage, lacking: [] }))
  for (const { phase, zones } of opening.lacking ?? []) {
    const certified = await factory(`stage certify ${change} ${phase} --json`, CERTIFIED, 'Certify')
    if (certified && certified.certified) continue
    repairs[phase] = (repairs[phase] ?? 0) + 1
    if (repairs[phase] > REPAIRS) return stop(phase, 'its checks still fail')
    const repair = await factory(open(phase), OPENING, 'Open')
    if (!repair || repair.state !== 'opened') return stop(phase, 'it could not be opened again')
    opened.push(...(repair.open ?? []).filter((stage) => stage.phase === phase).map((stage) => ({ stage, lacking: zones })))
  }

  const merged = await parallel(opened.map(({ stage, lacking }) => () => build(stage, lacking)))
  const failed = []
  for (const [index, { stage }] of opened.entries()) {
    const merging = merged[index]
    if (merging && merging.state === 'merged') built.push({ phase: stage.phase, title: stage.title, commit: merging.commit })
    else failed.push({ phase: stage.phase, reason: merging ? [merging.state, ...(merging.findings ?? [])].join('\n') : 'no answer' })
  }
  if (failed.length) return stop(failed[0].phase, failed[0].reason)
}
return stopped(`${ROUNDS} rounds`)
