# Disposable integration storage

Use an owner-controlled local machine with MongoDB and mongosh installed. Reserve port 37127 exclusively for synthetic tests. Never reuse an existing database, app URI, tunnel or shared service. This single-member set has no authentication; use only on a trusted machine.

Start with a new empty temporary directory (replace `TEST_DIR` with its absolute path). In PowerShell or Bash:

```sh
mongod --bind_ip 127.0.0.1 --port 37127 --replSet rerouteTest --dbpath "TEST_DIR"
```

After confirming **that process** owns the port, in another terminal initialize once:

```sh
mongosh --norc --host 127.0.0.1 --port 37127 --eval 'rs.initiate({_id:`rerouteTest`,members:[{_id:0,host:`localhost:37127`}]})'
```

Wait for PRIMARY. From the project root run `npm test -w backend -- isolation.test.js -t harness`. Missing or mismatched storage fails tests; no downloads or fallback. `withMongo(async (first, second) => { ... }, registerModels)` registers models on each independent connection and awaits indexes before the callback. It drops only its random database in finally. After testing stop the dedicated process with Ctrl+C and discard only its temporary directory (including leftovers after interrupted runs).
