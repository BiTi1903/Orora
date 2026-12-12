// Minimal Firestore double: preserves Date values and serializes transactions.
// Integration with real Firebase credentials remains a deployment check.
export function memoryDb() {
  const records = new Map();
  let queue = Promise.resolve();
  const snap = (ref) => ({ ref, id: ref.id, exists: records.has(ref.path), data: () => structuredClone(records.get(ref.path)) });
  const applyFields = (existing, incoming, merge) => {
    const base = merge && existing ? structuredClone(existing) : {};
    for (const [k, v] of Object.entries(incoming || {})) {
      if (v && typeof v === "object" && v.constructor?.name === "NumericIncrementTransform" && typeof v.operand === "number") {
        base[k] = (typeof base[k] === "number" ? base[k] : 0) + v.operand;
      } else {
        base[k] = structuredClone(v);
      }
    }
    return base;
  };
  const ref = (path) => ({
    path, id: path.split("/").at(-1),
    get: async () => snap(ref(path)),
    set: async (value, options) => { records.set(path, applyFields(records.get(path), value, Boolean(options?.merge))); },
    delete: async () => { records.delete(path); },
    collection: (name) => query(`${path}/${name}`),
  });
  const query = (path, settings = {}) => ({
    where: (field, operator, value) => { if (!["==", "in", ">=", "<=", ">", "<"].includes(operator)) throw Error("Unsupported query"); return query(path, { ...settings, where: [...(settings.where || []), { field, value, operator }] }); },
    select: () => query(path, settings),
    doc: (id) => ref(`${path}/${id}`),
    orderBy: (field, direction) => query(path, { ...settings, field, direction }),
    limit: (limit) => query(path, { ...settings, limit }),
    startAfter: (cursor) => query(path, { ...settings, cursor }),
    count: () => ({ get: async () => { const page = await query(path, settings).get(); return { data: () => ({ count: page.docs.length }) }; } }),
    get: async () => {
      let docs = [...records.keys()].filter((key) => key.startsWith(`${path}/`) && key.slice(path.length + 1).indexOf("/") === -1).map((key) => snap(ref(key)));
      for (const condition of settings.where || []) docs = docs.filter((doc) => {
        const value = condition.field.split(".").reduce((item,key)=>item?.[key],doc.data());
        if(condition.operator === 'in')return condition.value.includes(value);
        if(condition.operator === '>=')return value >= condition.value;
        if(condition.operator === '<=')return value <= condition.value;
        if(condition.operator === '>')return value > condition.value;
        if(condition.operator === '<')return value < condition.value;
        return value === condition.value;
      });
      docs.sort((a, b) => ["createdAt","updatedAt","completedAt","paymentReminderDueAt"].includes(settings.field) ? ((a.data()[settings.field] - b.data()[settings.field]) || a.id.localeCompare(b.id)) * (settings.direction === "desc" ? -1 : 1) : a.id.localeCompare(b.id));
      if (settings.cursor?.data) {
        const index = docs.findIndex((doc) => doc.id === settings.cursor.id);
        docs = index < 0 ? [] : docs.slice(index + 1);
      } else if (settings.cursor) docs = docs.filter((doc) => doc.id > settings.cursor);
      return { docs: docs.slice(0, settings.limit || Infinity) };
    },
  });
  const db = {
    doc: ref,
    collection: (name) => query(name),
    runTransaction: (work) => {
      const run = queue.then(async () => {
        const writes = [];
        const tx = {
          get: async (reference) => reference.path ? snap(reference) : reference.get(),
          getAll: async (...refs) => refs.map(snap),
          set: (reference, value, options) => writes.push(() => reference.set(value, options)),
          update: (reference, value) => writes.push(() => reference.set(value, {merge:true})),
          delete: (reference) => writes.push(() => reference.delete()),
        };
        const result = await work(tx);
        for (const write of writes) await write();
        return result;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
  return db;
}

export function response() {
  return {
    headers: {}, statusCode: 200, body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.body = value; return this; },
  };
}
