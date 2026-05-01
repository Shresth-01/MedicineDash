import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");

// Per-file write queue to serialize concurrent writes (prevents
// "read-modify-write" races when two requests mutate the same file).
const writeQueues = new Map();

function enqueueWrite(filename, task) {
  const prev = writeQueues.get(filename) || Promise.resolve();
  const next = prev.then(task, task);
  // Always release the lock, even on failure.
  const released = next.catch(() => {});
  writeQueues.set(filename, released);
  return next;
}

export async function readJson(filename) {
  const fp = path.join(DATA_DIR, filename);
  const raw = await readFile(fp, "utf8");
  return JSON.parse(raw);
}

export function writeJson(filename, data) {
  return enqueueWrite(filename, async () => {
    const fp = path.join(DATA_DIR, filename);
    const tmp = `${fp}.tmp`;
    // Atomic write: write to tmp, then rename.
    await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await rename(tmp, fp);
  });
}

// Read-modify-write under the same per-file lock.
export function updateJson(filename, mutator) {
  return enqueueWrite(filename, async () => {
    const fp = path.join(DATA_DIR, filename);
    const raw = await readFile(fp, "utf8");
    const next = await mutator(JSON.parse(raw));
    const tmp = `${fp}.tmp`;
    await writeFile(tmp, JSON.stringify(next, null, 2), "utf8");
    await rename(tmp, fp);
    return next;
  });
}
