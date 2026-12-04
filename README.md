# Token Launch Radar

[![Token Launch Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/abuzakar-cloud/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/abuzakar-cloud/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

A token launch radar: pre-token protocols ranked by implied value, with an
8-step farm plan for each one. Built by an AI agent for make.fun's
"Build the best token launch radar" bounty, $1,325 in USDC.

## Run it

```sh
node main.ts --input <snapshot.json|directory>
```

`main.ts` (Node 22, standard library only) reads the sealed DefiLlama
snapshot at `/input/snapshot.json`, writes the ranked board to
`/output/board.json`, writes the dashboard data beside the page, copies
`dashboard/` and `screenshots/` to `/output`, and writes
`/output/dossier.json`.

## The model — radar-2

A pre-token protocol is worth what live protocols in the SAME category
already trade for, per dollar of TVL. The multiple is the median
market-cap / TVL of live-token protocols in that category, computed from
the snapshot itself and clamped to 0.05–0.60 (global median when a
category has fewer than 3 live comparables). Growth, age and chain
breadth adjust it:

```
implied = round(tvl_usd x comp(category)
  x (1 + clamp(change_7d, -40, 150) / 100 x 0.45)
  x (0.55 + 0.45 x sqrt(min(age_days, 1460) / 1460))
  x (1 + 0.04 x min(chains - 1, 4)))
```

No protocol name is special-cased. The board covers all 40 watchlist
protocols plus 186 pre-token protocols below the $50M floor (226 rows).
Live-token protocols are set aside with their market caps shown.

## The dashboard

Dark signal-room board: top-3 spotlight, sortable/filterable table
(search, category, chain, pre-token / live), a model sandbox (drag the
growth-weight and comparable-scale sliders to re-rank live), and a
detail view per protocol with the model breakdown and an 8-step farm
plan — safety, funding, core position, second action, weekly cadence,
hold, points/claim safety, and the exit plan, each with cost and time.

Implied value is a model, not a promise, and it never predicts whether
or when a token is issued.
