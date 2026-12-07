/*
 * server.js — NOT FOLK backend (Node.js, zero dependencies).
 *
 *   API server on PORT (default 3001). Static files are served separately by web.js.
 *
 *   GET    /api/health                 -> { ok: true }
 *   GET    /api/circuits               -> { circuits: [names] }
 *   GET    /api/circuits/:name         -> circuit JSON
 *   POST   /api/circuits/:name         -> save circuit JSON
 *   DELETE /api/circuits/:name         -> remove saved circuit
 *   POST   /api/simulate               -> body = circuit JSON, returns evaluation
 *
 * Saved circuits persist to data/circuits.json on disk.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const Logic = require('./public/logic.js');

const PORT = parseInt(process.env.PORT || '3001', 10);
const DATA_DIR = path.join(__dirname, 'data');
const STORE = path.join(DATA_DIR, 'circuits.json');

/* ---------------- tiny JSON file store ---------------- */
function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE)) fs.writeFileSync(STORE, '{}');
}
function readStore() {
  ensureStore();
  try { return JSON.parse(fs.readFileSync(STORE, 'utf8')) || {}; }
  catch { return {}; }
}
function writeStore(obj) {
  ensureStore();
  const tmp = STORE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, STORE); // atomic-ish
}
function safeName(name) {
  return String(name || '').trim().replace(/[^a-zA-Z0-9 _.-]/g, '').slice(0, 80);
}

/* ---------------- helpers ---------------- */
function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}
function readBody(req, limit = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sanitizeQ(v) {
  if (Array.isArray(v)) return v.slice(0, 4).map(x => (x ? 1 : 0));
  return v ? 1 : 0;
}

/* sanitize an incoming circuit before simulating */
function sanitizeCircuit(raw) {
  const comps = Array.isArray(raw && raw.components) ? raw.components : [];
  const wires = Array.isArray(raw && raw.wires) ? raw.wires : [];
  const components = comps
    .filter(c => c && Logic.TYPE_INFO[c.type] && Number.isFinite(+c.id))
    .map(c => ({
      id: +c.id,
      type: c.type,
      x: +c.x || 0,
      y: +c.y || 0,
      state: c.state ? 1 : 0,
      outCount: Math.max(1, Math.min(Logic.JUNCTION_SLOTS, +c.outCount || 1)),
      label: typeof c.label === 'string' ? c.label.slice(0, 64) : undefined,
      q: sanitizeQ(c.q),
      lastClk: c.lastClk ? 1 : 0,
    }));
  const ids = new Set(components.map(c => c.id));
  const cleanWires = wires
    .filter(w => w && ids.has(+w.fc) && ids.has(+w.tc))
    .map(w => ({ fc: +w.fc, fp: +w.fp || 0, tc: +w.tc, tp: +w.tp || 0 }));
  return { components, wires: cleanWires };
}

/* ---------------- routes ---------------- */
const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') { send(res, 204, {}); return; }

    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);

    // GET /api/health
    if (req.method === 'GET' && url.pathname === '/api/health') {
      send(res, 200, { ok: true, name: 'not-folk', time: new Date().toISOString() });
      return;
    }

    // POST /api/simulate
    if (req.method === 'POST' && url.pathname === '/api/simulate') {
      const body = await readBody(req);
      let raw; try { raw = JSON.parse(body || '{}'); } catch { send(res, 400, { error: 'invalid JSON' }); return; }
      const circuit = sanitizeCircuit(raw);
      // combinational settle + one synchronous rising-edge step for clocked components
      const result = Logic.stepCircuit
        ? Logic.stepCircuit(circuit.components, circuit.wires)
        : Logic.evaluate(circuit);
      send(res, 200, { circuit, result });
      return;
    }

    // /api/circuits ...
    if (parts[0] === 'api' && parts[1] === 'circuits') {
      const store = readStore();

      if (req.method === 'GET' && parts.length === 2) {
        send(res, 200, { circuits: Object.keys(store).sort() });
        return;
      }

      const name = safeName(decodeURIComponent(parts.slice(2).join('/')));
      if (!name) { send(res, 400, { error: 'name required' }); return; }

      if (req.method === 'GET') {
        if (!(name in store)) { send(res, 404, { error: 'not found' }); return; }
        send(res, 200, store[name]);
        return;
      }
      if (req.method === 'POST') {
        const body = await readBody(req);
        let raw; try { raw = JSON.parse(body || '{}'); } catch { send(res, 400, { error: 'invalid JSON' }); return; }
        const circuit = sanitizeCircuit(raw.circuit || raw);
        store[name] = { name, savedAt: new Date().toISOString(), ...circuit };
        writeStore(store);
        send(res, 200, { ok: true, name });
        return;
      }
      if (req.method === 'DELETE') {
        delete store[name]; writeStore(store);
        send(res, 200, { ok: true });
        return;
      }
    }

    send(res, 404, { error: 'not found' });
  } catch (err) {
    send(res, 500, { error: String(err && err.message || err) });
  }
});

ensureStore();
server.listen(PORT, () => {
  console.log(`  NOT FOLK API  ->  http://localhost:${PORT}`);
  console.log(`  storage                   ->  ${STORE}`);
});
