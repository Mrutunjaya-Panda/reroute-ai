// Trusted composition supplies the model, policy and public scalar field names.
// Return plain results only: never a chainable query, document or aggregation.
export function scopedRepository({ model, tenantFor, resource, fields }) {
  const writable = new Set(fields);
  const projection = { _id: 0, localId: 1 };
  for (const field of writable) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field) || field in Object.prototype
      || ['tenantId', 'localId', 'createdAt', 'updatedAt'].includes(field)) {
      throw new Error('Invalid repository field');
    }
    projection[field] = 1;
  }

  function filter(scope, localId, action) {
    const tenantId = tenantFor(scope, resource, action);
    if (typeof localId !== 'string' || !localId.trim()) throw new Error('Invalid local ID');
    return { tenantId, localId };
  }

  function changes(input) {
    if (!input || Object.getPrototypeOf(input) !== Object.prototype) throw new Error('Invalid update');
    const entries = Object.entries(input);
    for (const [key, value] of entries) {
      if (!writable.has(key) || !(typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value))) {
        throw new Error('Invalid update');
      }
    }
    if (!entries.length) throw new Error('Empty update');
    return { $set: Object.fromEntries(entries) };
  }

  // Mongoose can reintroduce _id on upsert, so enforce the output contract independently.
  async function result(query) {
    const row = await query.lean().exec();
    if (!row) return null;
    return Object.fromEntries(Object.entries(row).filter(([key]) => projection[key] === 1));
  }

  async function write(scope, localId, input, upsert) {
    const match = filter(scope, localId, 'write');
    return result(model.findOneAndUpdate(match, changes(input), {
      upsert, projection: { ...projection }, returnDocument: 'after', runValidators: true, strictQuery: 'throw',
    }));
  }

  return Object.freeze({
    async read(scope, localId) {
      return result(model.findOne(filter(scope, localId, 'read'), { ...projection }, { strictQuery: 'throw' }));
    },
    update: (scope, id, input) => write(scope, id, input, false),
    upsert: (scope, id, input) => write(scope, id, input, true),
    async count(scope) {
      const tenantId = tenantFor(scope, resource, 'aggregate');
      const [result] = await model.aggregate([{ $match: { tenantId } }, { $count: 'total' }]).exec();
      return result?.total ?? 0;
    },
  });
}
