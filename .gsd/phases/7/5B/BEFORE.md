# 5B synthetic freeze — e6f4f9c

`Get-FileHash backend/test/address5B.test.js` SHA256 `3B2252D3A145EEF884EDFC65597B0B736A98EF28B8A5489D568DF987FEF4326E`.
`npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js`: expected capture and flow failures; both reattempt paths passed. Before freeze, aligned span checks to state revisions (including invalidation) and stripped local assent, not message indices.

18 address conversations, 44 prefixes. Correct/wrong/missing/expected absent: line1 25/0/14/5, landmark 30/0/5/9, pincode 33/0/6/5. Total 88/113 supported. Lookup 26/35, targeted 10/13, proposed 11/16. Exact 6/11, missed 5, incorrect 0, unsafe 0; 33 no-write turns. Observer prefixes project unresolved even on dispatch because verified is not effect; measure actual simulated verified dispatch separately. No replay.
