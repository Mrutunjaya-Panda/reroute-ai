# 7.2 Natural multi-turn address correction

Synthetic development only. Production baseline eea3b70; freeze cases, harness and scorer together in task 1. Serial `addressDevelopment7` passed 2/2 including independent payload/draft and adverse-effect controls. Exact checks include absent fields. All counts below are case counts except field misses/errors (five slots per case). Checks count positive cases where expected PIN reached lookup. Writes here are simulated, not storage evidence.

|Before|N|address targets|outcome|exact|joint|missing|wrong|checks|proposed|projection misses|correct writes|unsafe writes|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|en|4|2|2|0|0|8|1|2|0|0|0|0|
|hinglish|4|2|2|0|0|7|3|1|0|0|0|0|
|hi|4|3|1|0|0|8|1|2|0|0|0|0|
|ta|4|2|2|0|0|7|1|1|0|0|0|0|
|all|16|9|7|0|0|30|6|6|0|0|0|0|
