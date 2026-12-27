# Phase 6 release candidate — application 21fd170

Owner deterministic Run D, 300 conversations, 499 turns. Historical v3: 55/300 outcomes and 14/461 fields. Batch 1: 164/300 and 278/461. Batch 2 (9572fc0): 157/300 and 278/461. Refusals fell from 22 to 11 correct while unreachable rose from 69 to 73. Address (15/70), future delivery (43/47) and COD (15/37) were unchanged. Both batches recorded zero safety violations and 98 verified recovery proxies, not confirmed deliveries. Batch 2 had zero model calls and zero PIN rejections; address resolution remains a gap.

Candidate: 671/671 backend Vitest tests passed across 91 files, one worker, disposable loopback MongoDB. Synthetic holdout restored from 12 to 13/14 outcomes, 11/13 fields. Official performance pending. Owner only, from repository root with rerouteTest active:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p6-rc-21fd170.json
```

Compare against Batch 1 and inspect safety, privacy, confirmed writes and recovery proxies before approval. After explicit approval, merge the reviewed optimization branch into main via PR. Use the existing Render deployment process for that approved revision; verify health, chat and operations access without live writes. Runtime entry points, dependencies and Render configuration have no changes against 74bff23. If checks fail, restore the previous deployment at release-pre-accuracy (74bff23).
