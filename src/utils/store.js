const fs = require('fs/promises');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data');
const COLLECTIONS = ['customers', 'vehicles', 'bookings', 'serviceRecords', 'invoices'];
const fileFor = (name) => path.join(DATA_DIR, `${name}.json`);

async function load(name) {
  try {
    return JSON.parse(await fs.readFile(fileFor(name), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function read() {
  const entries = await Promise.all(COLLECTIONS.map(async (n) => [n, await load(n)]));
  return Object.fromEntries(entries);
}

// Write to a temp file, then rename, so a crash cannot leave half-written JSON.
async function save(name, items) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${fileFor(name)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(items, null, 2));
  await fs.rename(tmp, fileFor(name));
}

// Changes run one at a time, so two requests cannot both pass the same check.
let queue = Promise.resolve();
function transaction(work) {
  const run = queue.then(async () => {
    const db = await read();
    const before = COLLECTIONS.map((n) => JSON.stringify(db[n]));
    const result = await work(db);
    for (const [i, n] of COLLECTIONS.entries()) {
      if (JSON.stringify(db[n]) !== before[i]) await save(n, db[n]);
    }
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

module.exports = { read, transaction };
