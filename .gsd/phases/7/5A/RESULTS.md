# Batch 5A — offline candidate ce1e32f4c126013dcbb582c03ed8bc9f2f431223

**Release blocked.** Compare with `f5c4afe` on `feat/accuracy-v2`. [Verification](VERIFICATION.md) supersedes intermediate measurements.

| Evidence | Before | Candidate |
|---|---:|---:|
| Development address conversations exact | 22/34 | 34/34 |
| Development address effects exact / incorrect / missing | 12/8/4 | 23/0/0 |
| Development other conversations exact | 29/30 | 30/30 |
| Independent address target fields correct / missing / wrong | 83/62/15 | 55/101/4 |
| Independent address effects exact / incorrect / missing | 7/1/24 | 7/3/22 |
| Prior multilingual first turns | 68/104 | 68/104 |

The development sets used simulated dispatch. Independent sets are frozen regression evidence; no individual examples were inspected. All 24 address controls remained inert or opted out as required. Joint gains came from controls. Four missed opt-outs and seven false schedule labels remain. No official improvement established.

The parser distinguishes street continuation, locality and postposed landmarks. Draft validation binds fields to consumed text and revision; isolated PIN disputes preserve supported siblings. Ambiguous clauses still clear too much information. The approved payload can still differ from the intended address. Corrected language fallback, payer questions, withdrawal forms and receipt tenant predicates. [Routing test rationale](4-SUMMARY.md): exercise real eligible inference and deterministic bypass independently. No changes to evaluator, thresholds or frozen fixtures.

Single serial backend run at `0d3a8b4`: 1579/1594 passed. Focused follow-ups addressed nine failures. Six remain unresolved: historical synthetic 12/14 against 13 required, five frozen model invocation/takeover expectations. The current eligible takeover path passed separately. No final green full run. Final retention selector 35/35. C/D system free GB 35.22/95.17 → 35.74/95.10. Temporary DB and execution logs removed.

## Owner-only deterministic replay

Use Node 22 from the repository root on D:. Start only with port 37127 free. The following PowerShell block creates a new disposable replica set, verifies its process before initialization, waits for PRIMARY and runs the original CLI. It leaves the aggregate in the existing ignored local evaluation directory. Use a fresh output name if already run. Never share the input files.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $env:TEMP = $env:TMP = 'D:\DevCache\temp'
  $env:npm_config_cache = 'D:\DevCache\npm'
  if ((git branch --show-current) -ne 'feat/accuracy-v2') { throw 'Wrong branch' }
  git diff --quiet ce1e32f -- backend package-lock.json package.json
  if ($LASTEXITCODE) { throw 'Candidate differs' }
  if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 37127) { throw 'Port in use' }
  $dir = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ('rr5a-' + [guid]::NewGuid()))
  $db = Start-Process mongod -ArgumentList "--bind_ip 127.0.0.1 --port 37127 --replSet rerouteTest --dbpath $dir --logpath $dir\mongo.log --wiredTigerCacheSizeGB 0.3" -PassThru -NoNewWindow
  try {
    node -e 'const M=require(`mongodb`).MongoClient; M.connect(`mongodb://127.0.0.1:37127/?directConnection=true`).then(async c=>{const d=c.db(`admin`);if((await d.command({serverStatus:1})).pid!==Number(process.argv[1]))throw Error();await d.command({replSetInitiate:{_id:`rerouteTest`,members:[{_id:0,host:`localhost:37127`}]}});await c.close();const r=await M.connect(`mongodb://127.0.0.1:37127/?replicaSet=rerouteTest`);await r.close()}).catch(()=>process.exit(1))' $db.Id
    if ($LASTEXITCODE) { throw 'Test storage not ready' }
    node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p7-5a-ce1e32f.json
    if ($LASTEXITCODE) { throw 'Replay failed' }
  } finally {
    if (!$db.HasExited) {
      node -e 'const M=require(`mongodb`).MongoClient;M.connect(`mongodb://127.0.0.1:37127/?directConnection=true`).then(async c=>{const d=c.db(`admin`);if((await d.command({serverStatus:1})).pid===Number(process.argv[1]))await d.command({shutdown:1}).catch(()=>{});await c.close()})' $db.Id
    }
    if ($db.WaitForExit(30000)) { Remove-Item -LiteralPath $dir.FullName -Recurse -Force } else { Write-Warning "Check dedicated process $($db.Id) and $dir" }
  }
}
```

Compare only if 300 conversations, 499 turns, 21 silent, 461 expected fields, zero unscored and zero model attempts. Submitted reference: 162 outcomes and 276 fields correct. Share sanitized aggregates only.
