export async function createLimits(connection, { chatLimit = 20, now = Date.now } = {}) {
  const counters = connection.db.collection('browserLimits');
  await counters.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  return async (kind, owner, ip) => {
    const cap = { history: 60, message: chatLimit, start: 5 }[kind];
    const minute = Math.floor(now() / 60000);
    for (const [subject, limit] of [[`ip:${ip}`, cap * 5], [`owner:${owner}`, cap]]) {
      const row = await counters.findOneAndUpdate({ _id: `${minute}:${kind}:${subject}` },
        { $inc: { count: 1 }, $setOnInsert: { expires: new Date((minute + 2) * 60000) } },
        { upsert: true, returnDocument: 'after' });
      if (row.count > limit) return false;
    }
    return true;
  };
}
