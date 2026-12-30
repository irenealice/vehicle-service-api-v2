const fs = require('fs/promises');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
let queue = Promise.resolve();

async function read(file) {
  try {
    const text = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
    return text.trim() ? JSON.parse(text) : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Writes run one at a time so parallel requests cannot overwrite each other
function update(file, mutate) {
  const task = queue.then(async () => {
    const next = mutate(await read(file));
    const target = path.join(DATA_DIR, file);
    await fs.writeFile(`${target}.tmp`, JSON.stringify(next, null, 2));
    await fs.rename(`${target}.tmp`, target);
    return next;
  });
  queue = task.catch(() => {});
  return task;
}

module.exports = { read, update };
