const { once } = require('node:events');
const { fork } = require('node:child_process');

// Use a plain Node child for the backend ESM graph. Disconnect also releases
// the guarded replica-set database if the test runner exits unexpectedly.
module.exports = async () => {
  const child = fork(__filename, ['serve']);
  const exit = once(child,'exit');
  await Promise.race([once(child,'message'),exit.then(()=>{throw Error('Test server failed')})]);
  return async () => { child.disconnect(); await exit; };
};
if (process.argv[2] === 'serve' && process.send) main().catch(()=>{ console.error('Loopback setup or cleanup failed'); process.exitCode=1; process.disconnect?.(); });

async function main() {
  global.fetch = async () => { throw Error('Network denied'); };
  const { withMongo } = await import('../backend/test/support/mongo.js');
  const { setup,config } = await import('../backend/test/support/browser.js');
  const { createApp } = await import('../backend/src/app.js');
  await withMongo(async connection => {
    const { runtime, posts, advance } = await setup(connection,false,4);
    const options = {config,connection,runtime,logger:{info(){},warn(){},error(){}},db:{checkReadiness(){}}};
    const api = createApp(options);
    // Keep HTTP-only loopback session cookies while exercising production SPA fallback.
    const spa = createApp({...options,config:{...config,NODE_ENV:'production',browser:{enabled:false}}});
    const server = require('node:http').createServer(async (req,res) => {
      // Loopback harness only. No API interception or production test routes.
      if (req.url==='/fixture/tick' && req.method==='POST') {
        advance(600001); await runtime.tick(); return res.end(String(posts.length));
      }
      if (req.url==='/fixture/reset' && req.method==='POST') {
        // Each spec gets a new browser context. End prior synthetic leases
        // without recycling touched shipments or raising the active-owner cap.
        await connection.db.collection('demoPool').updateMany({current:true},{$set:{current:false}});
        await Promise.all(['tmsBudgets','browserLimits','loginAttempts']
          .map(name=>connection.db.collection(name).deleteMany({})));
        return res.end('ok');
      }
      if (req.url==='/fixture/count') return res.end(String(posts.length));
      (req.url.startsWith('/api/') ? api : spa)(req,res);
    });
    try {
      server.listen(42619,'127.0.0.1');
      await once(server,'listening');
      if (process.connected) { process.send('ready'); await once(process,'disconnect'); }
    } finally {
      server.close(); server.closeAllConnections(); await runtime.stop();
    }
  });
}
