// One document per vault-derived token. All transitions serialize on _id.
const active = field => ({ $filter: { input: { $ifNull: [field, []] }, cond: { $gt: ['$$this.until', '$time'] } } });
const without = id => ({ $filter: { input: '$queue', cond: { $ne: ['$$this.id', id] } } });
const lane = bulk => ({ $filter: { input: '$queue', cond: { $eq: ['$$this.bulk', bulk] } } });

export function createBudget(connection, { dbNow } = {}) {
  const ledger = connection.db.collection('tmsBudgets');
  async function update(token, stages) {
    return ledger.findOneAndUpdate({ _id: token }, [
      { $set: { time: dbNow ? dbNow() : { $toLong: '$$NOW' } } },
      { $set: { queue: active('$queue'), sends: active('$sends'), cooldown: { $ifNull: ['$cooldown', 0] } } },
      ...stages,
    ], { upsert: true, returnDocument: 'after', writeConcern: { w: 'majority' }, timeoutMS: 2000 });
  }
  return {
    poll(token, id, bulk, ttl, config, enqueue) {
      const ticket = { id, bulk, until: { $add: ['$time', Math.min(ttl, 120000)] } };
      // Leave queue space for foreground even under bulk overload.
      const add = { $and: [enqueue, { $lt: [{ $size: '$queue' }, bulk ? 48 : 64] }] };
      const head = { $first: { $concatArrays: [lane(false), lane(true)] } };
      const capacity = [
        { $lte: ['$cooldown', '$time'] }, { $eq: ['$head.id', id] },
        { $lt: [{ $size: '$sends' }, Math.min(28, config.totalPerMinute)] },
      ];
      if (bulk) capacity.push({ $lt: [{ $size: { $filter: { input: '$sends', cond: '$$this.bulk' } } }, Math.min(14, config.bulkPerMinute)] });
      // Crash fallback: 10s dispatch lease + maximum request lifetime + full window.
      const hold = { id, bulk, dispatchBy: { $add: ['$time', 10000] }, until: { $add: ['$time', 78000] } };
      return update(token, [
        { $set: { queue: { $cond: [add, { $concatArrays: ['$queue', [ticket]] }, '$queue'] } } },
        { $set: { head } }, { $set: { admitted: { $and: capacity } } },
        { $set: {
          queue: { $cond: ['$admitted', without(id), '$queue'] },
          sends: { $cond: ['$admitted', { $concatArrays: ['$sends', [hold]] }, '$sends'] },
        } }, { $unset: ['head', 'admitted'] },
      ]);
    },
    confirm: token => update(token, []),
    cancel: (token, id) => update(token, [{ $set: { queue: without(id) } }]),
    finish: (token, id, delay) => update(token, [{ $set: {
      cooldown: { $max: ['$cooldown', { $add: ['$time', delay] }] },
      sends: { $map: { input: '$sends', in: { $cond: [
        { $eq: ['$$this.id', id] }, { id, bulk: '$$this.bulk', until: { $add: ['$time', 60000] } }, '$$this',
      ] } } },
    } }]),
  };
}
