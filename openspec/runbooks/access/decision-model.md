# decision-model

### Procedure: probe-decision-model · Check access to the decision model

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @env:local,prod @probed:2026-12-30 @keys:OPEN_CODE_API_KEY @by:person -->

**When** A checkout is set up, a cloud environment is created, or `factory` names the decision model as what it could not reach.

**Requires** A key of OpenCode Go in `OPEN_CODE_API_KEY`: in the `.env` of the original checkout, which git ignores, or in the environment variables of a cloud environment. It is never written in the repository, an issue or a log.

**Steps**

1. Load the key without printing it: `set -a; . ./.env; set +a`. In a cloud session it is already in the environment.
2. Ask the two pairs in one request, with the command below.
3. Read the status: 401 is a key the model refuses, which is for the person; 429 is a used-up allowance, which comes back by itself.
4. In a worktree with no `.env`, run `pnpm exec factory equipment inspect --fix`, which copies the one of the original checkout.
5. In a cloud environment, the person adds `OPEN_CODE_API_KEY` to its environment variables in Claude Code on the web. Until they do, every plan is refused there by name.

```bash
curl -s -w '\n%{http_code}\n' -H "authorization: Bearer $OPEN_CODE_API_KEY" -H 'content-type: application/json' -d '{"model":"jev-1.16","state":"File a.ts: list(xs){ return xs.filter(x => x.required) }\nFile b.ts: deps(xs){ return xs.filter(x => x.required) }\nFile c.ts: list(xs){ return xs.filter(x => x.required) }\nFile d.ts: deps(xs){ return this.c.deps(xs) }","questions":{"pair_a":{"type":"noul","instructions":"Do a.ts and b.ts both independently implement the filtering rule?"},"pair_b":{"type":"noul","instructions":"Do c.ts and d.ts both independently implement the filtering rule?"}}}' https://opencode.ai/inference/go/systemone/v1/systemone
```

**Verification** It answers 200, with `pair_a` above 0.85 and `pair_b` below 0.15. On 2026-12-30 it answered 0.97 and 0.04 in 0.40 s.
