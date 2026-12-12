/*
 * logic.test.js - shared simulation engine tests.
 * Run:  node --test
 *
 * Focus: feedback loops (fixed-point settling) and flip-flop clock edges,
 * the two areas where bugs hide.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../public/logic.js');

/* ---------------- helpers ---------------- */
let nextId = 1;
function comp(type, extra) {
  return Object.assign({ id: nextId++, type, x: 0, y: 0, state: 0 }, extra || {});
}
function wire(fc, fp, tc, tp) { return { fc, fp, tc, tp }; }

/* settle a circuit once (no clock edge unless clock is high with lastClk 0) */
function settle(components, wires, seed) {
  return Logic.evaluate({ components, wires }, undefined, seed);
}
/* one synchronous step (mutates q/lastClk on the components) */
function step(components, wires) {
  return Logic.stepCircuit(components, wires);
}
function qOf(c) { return c.q ? 1 : 0; }

/* clock helper: drive a switch input high then low, stepping once each */
function pulse(components, wires, clk) {
  clk.state = 1; const high = step(components, wires);
  clk.state = 0; const low = step(components, wires);
  return { high, low };
}

/* ---------------- combinational sanity ---------------- */
test('basic gates compute expected values', () => {
  assert.deepEqual(Logic.compute({ type: 'and' }, [1, 1]), [1]);
  assert.deepEqual(Logic.compute({ type: 'and' }, [1, 0]), [0]);
  assert.deepEqual(Logic.compute({ type: 'or' }, [0, 1]), [1]);
  assert.deepEqual(Logic.compute({ type: 'xor' }, [1, 1]), [0]);
  assert.deepEqual(Logic.compute({ type: 'nand' }, [1, 1]), [0]);
  assert.deepEqual(Logic.compute({ type: 'not' }, [1]), [0]);
});

test('tri-state drives Z when disabled', () => {
  assert.deepEqual(Logic.compute({ type: 'tristate' }, [1, 0]), ['Z']);
  assert.deepEqual(Logic.compute({ type: 'tristate' }, [1, 1]), [1]);
});

test('unconnected inputs read as 0', () => {
  const a = comp('and'); const led = comp('led');
  const r = settle([a, led], [wire(a.id, 0, led.id, 0)]);
  assert.equal(r.led[led.id], 0);
});

/* ---------------- feedback loops ---------------- */
test('inverter feeding itself terminates (oscillator, capped fixed point)', () => {
  const not = comp('not');
  const r = settle([not], [wire(not.id, 0, not.id, 0)]);
  assert.ok(r.outputs[not.id], 'returns an output');
  assert.equal(r.wires.length, 1);
});

test('three-inverter ring terminates and is stable-looking', () => {
  const a = comp('not'), b = comp('not'), c = comp('not');
  const r = settle([a, b, c], [wire(a.id, 0, b.id, 0), wire(b.id, 0, c.id, 0), wire(c.id, 0, a.id, 0)]);
  assert.equal(r.wires.length, 3);
  for (const w of r.wires) assert.ok([0, 1, 'Z', null].includes(w.value));
});

test('cross-coupled NOR latch: set, hold, reset, hold', () => {
  const S = comp('input'), R = comp('input');
  const n1 = comp('nor'), n2 = comp('nor');
  // n1 = NOR(S, n2);  n2 = NOR(R, n1)
  const wires = [
    wire(S.id, 0, n1.id, 0), wire(n2.id, 0, n1.id, 1),
    wire(R.id, 0, n2.id, 0), wire(n1.id, 0, n2.id, 1),
  ];
  const comps = [S, R, n1, n2];

  // n2 is Q (the gate driven by R); n1 is Qbar (driven by S)
  // latch memory needs the previous outputs as the iteration seed
  let prev = null;
  S.state = 1; R.state = 0;                     // set
  let r = settle(comps, wires, prev); prev = r.outputs;
  assert.equal(r.outputs[n2.id][0], 1, 'Q set');
  assert.equal(r.outputs[n1.id][0], 0, 'Qbar cleared');

  S.state = 0; R.state = 0;                     // hold
  r = settle(comps, wires, prev); prev = r.outputs;
  assert.equal(r.outputs[n2.id][0], 1, 'Q holds');
  assert.equal(r.outputs[n1.id][0], 0);

  R.state = 1; S.state = 0;                     // reset
  r = settle(comps, wires, prev); prev = r.outputs;
  assert.equal(r.outputs[n2.id][0], 0, 'Q reset');
  assert.equal(r.outputs[n1.id][0], 1);

  R.state = 0;                                  // hold again
  r = settle(comps, wires, prev);
  assert.equal(r.outputs[n2.id][0], 0, 'Q holds after reset');
  assert.equal(r.outputs[n1.id][0], 1);
});

test('cross-coupled NAND latch (active-low) settles to a consistent state', () => {
  const S = comp('input', { state: 1 }), R = comp('input', { state: 1 });
  const n1 = comp('nand'), n2 = comp('nand');
  const wires = [
    wire(S.id, 0, n1.id, 0), wire(n2.id, 0, n1.id, 1),
    wire(R.id, 0, n2.id, 0), wire(n1.id, 0, n2.id, 1),
  ];
  const r = settle([S, R, n1, n2], wires);
  // S=R=1 holds; outputs must be complementary or both 1, never both 0
  const q1 = r.outputs[n1.id][0], q2 = r.outputs[n2.id][0];
  assert.ok(!(q1 === 0 && q2 === 0), 'not both 0 (forbidden state)');

  S.state = 0;                                   // set
  const r2 = settle([S, R, n1, n2], wires);
  assert.equal(r2.outputs[n1.id][0], 1);
  assert.equal(r2.outputs[n2.id][0], 0);
});

test('buffer feedback loop settles deterministically to 0', () => {
  const b = comp('buffer');
  const r = settle([b], [wire(b.id, 0, b.id, 0)]);
  assert.equal(r.outputs[b.id][0], 0);
});

test('junction inside a feedback loop terminates', () => {
  const j = comp('junction', { outCount: 2 });
  const n = comp('not');
  const wires = [wire(n.id, 0, j.id, 0), wire(j.id, 0, n.id, 0), wire(j.id, 1, n.id, 0)];
  const r = settle([j, n], wires);
  assert.ok(r.outputs[j.id]);
  assert.equal(r.outputs[j.id].length, 3);  // outCount 2 + spare slot
});

test('evaluate does not mutate sequential internal state', () => {
  const d = comp('dflipflop', { q: 0, lastClk: 0 });
  const clk = comp('input', { state: 1 });
  const din = comp('input', { state: 1 });
  const wires = [wire(clk.id, 0, d.id, 1), wire(din.id, 0, d.id, 0)];
  settle([d, clk, din], wires);
  assert.equal(d.q, 0, 'evaluate alone never clocks');
  assert.equal(d.lastClk, 0);
});

/* ---------------- flip-flop clock edges ---------------- */
test('D flip-flop captures only on a rising edge', () => {
  const clk = comp('input', { state: 0 });
  const din = comp('input', { state: 1 });
  const d = comp('dflipflop', { q: 0, lastClk: 0 });
  const wires = [wire(clk.id, 0, d.id, 1), wire(din.id, 0, d.id, 0)];

  step([clk, din, d], wires);
  assert.equal(qOf(d), 0, 'no edge yet');

  clk.state = 1; step([clk, din, d], wires);
  assert.equal(qOf(d), 1, 'rising edge captures 1');

  clk.state = 0; step([clk, din, d], wires);
  din.state = 0; step([clk, din, d], wires);
  assert.equal(qOf(d), 1, 'falling edge / low level does not change Q');

  clk.state = 1; step([clk, din, d], wires);
  assert.equal(qOf(d), 0, 'next rising edge captures 0');
});

test('D flip-flop ignores D changes while the clock stays high', () => {
  const clk = comp('input', { state: 1 });
  const din = comp('input', { state: 0 });
  const d = comp('dflipflop', { q: 0, lastClk: 0 });
  const wires = [wire(clk.id, 0, d.id, 1), wire(din.id, 0, d.id, 0)];

  step([clk, din, d], wires);          // initial high counts as an edge (lastClk starts 0)
  assert.equal(qOf(d), 0);
  din.state = 1;
  step([clk, din, d], wires);          // still high: no new edge
  assert.equal(qOf(d), 0, 'level-triggered capture must not happen');

  clk.state = 0; step([clk, din, d], wires);
  clk.state = 1; step([clk, din, d], wires);
  assert.equal(qOf(d), 1, 'captured on the next rising edge');
});

test('D flip-flop Q/QN outputs are complementary', () => {
  const d = comp('dflipflop', { q: 1, lastClk: 1 });
  const r = settle([d], []);
  assert.deepEqual(r.outputs[d.id], [1, 0]);
  d.q = 0;
  const r2 = settle([d], []);
  assert.deepEqual(r2.outputs[d.id], [0, 1]);
});

test('T flip-flop toggles only on rising edges with T=1', () => {
  const clk = comp('input', { state: 0 });
  const tIn = comp('input', { state: 1 });
  const tff = comp('tflipflop', { q: 0, lastClk: 0 });
  const wires = [wire(tIn.id, 0, tff.id, 0), wire(clk.id, 0, tff.id, 1)];

  step([clk, tIn, tff], wires);        // no edge
  assert.equal(qOf(tff), 0);

  pulse([clk, tIn, tff], wires, clk);
  assert.equal(qOf(tff), 1, 'toggles on edge');
  pulse([clk, tIn, tff], wires, clk);
  assert.equal(qOf(tff), 0, 'toggles back');

  tIn.state = 0;
  pulse([clk, tIn, tff], wires, clk);
  assert.equal(qOf(tff), 0, 'T=0 holds');
});

test('JK flip-flop exhaustive next state on rising edges', () => {
  const expected = (J, K, q) => (J && K ? q ^ 1 : J ? 1 : K ? 0 : q);
  for (let J = 0; J < 2; J++) for (let K = 0; K < 2; K++) for (let q = 0; q < 2; q++) {
    const clk = comp('input', { state: 0 });
    const jIn = comp('input', { state: J });
    const kIn = comp('input', { state: K });
    const ff = comp('jkflipflop', { q, lastClk: 0 });
    const wires = [wire(jIn.id, 0, ff.id, 0), wire(kIn.id, 0, ff.id, 1), wire(clk.id, 0, ff.id, 2)];
    pulse([clk, jIn, kIn, ff], wires, clk);
    assert.equal(qOf(ff), expected(J, K, q), `J=${J} K=${K} q=${q}`);
  }
});

test('SR flip-flop exhaustive next state on rising edges', () => {
  const expected = (S, R, q) => (S && !R ? 1 : !S && R ? 0 : q);
  for (let S = 0; S < 2; S++) for (let R = 0; R < 2; R++) for (let q = 0; q < 2; q++) {
    const clk = comp('input', { state: 0 });
    const sIn = comp('input', { state: S });
    const rIn = comp('input', { state: R });
    const ff = comp('srflipflop', { q, lastClk: 0 });
    const wires = [wire(sIn.id, 0, ff.id, 0), wire(rIn.id, 0, ff.id, 1), wire(clk.id, 0, ff.id, 2)];
    pulse([clk, sIn, rIn, ff], wires, clk);
    assert.equal(qOf(ff), expected(S, R, q), `S=${S} R=${R} q=${q}`);
  }
});

test('two flip-flops sharing a clock update on the same edge', () => {
  const clk = comp('input', { state: 0 });
  const d1 = comp('dflipflop', { q: 0, lastClk: 0 });
  const d2 = comp('dflipflop', { q: 0, lastClk: 0 });
  const one = comp('input', { state: 1 });
  const zero = comp('input', { state: 0 });
  const wires = [
    wire(one.id, 0, d1.id, 0), wire(clk.id, 0, d1.id, 1),
    wire(zero.id, 0, d2.id, 0), wire(clk.id, 0, d2.id, 1),
  ];
  clk.state = 1; step([clk, one, zero, d1, d2], wires);
  assert.equal(qOf(d1), 1);
  assert.equal(qOf(d2), 0);
});

test('4-bit register captures and holds a word', () => {
  const clk = comp('input', { state: 0 });
  const d = [comp('input', { state: 1 }), comp('input', { state: 1 }), comp('input', { state: 0 }), comp('input', { state: 1 })];
  const reg = comp('register4', { q: [0, 0, 0, 0], lastClk: 0 });
  const wires = d.map((x, i) => wire(x.id, 0, reg.id, i)).concat([wire(clk.id, 0, reg.id, 4)]);

  clk.state = 1; step([clk, ...d, reg], wires);
  assert.deepEqual(reg.q, [1, 1, 0, 1]);

  clk.state = 0; step([clk, ...d, reg], wires);
  d.forEach(x => x.state = 0); step([clk, ...d, reg], wires);
  assert.deepEqual(reg.q, [1, 1, 0, 1], 'holds while clock low');

  clk.state = 1; step([clk, ...d, reg], wires);
  assert.deepEqual(reg.q, [0, 0, 0, 0], 'recaptures on next edge');
});

test('4-bit counter increments, wraps and resets synchronously', () => {
  const clk = comp('input', { state: 0 });
  const rst = comp('input', { state: 0 });
  const ctr = comp('counter4', { q: [0, 0, 0, 0], lastClk: 0 });
  const wires = [wire(clk.id, 0, ctr.id, 0), wire(rst.id, 0, ctr.id, 1)];
  const value = () => ctr.q[0] + ctr.q[1] * 2 + ctr.q[2] * 4 + ctr.q[3] * 8;

  const comps = [clk, rst, ctr];
  pulse(comps, wires, clk); assert.equal(value(), 1);
  pulse(comps, wires, clk); assert.equal(value(), 2);
  for (let i = 0; i < 13; i++) pulse(comps, wires, clk);
  assert.equal(value(), 15);
  pulse(comps, wires, clk); assert.equal(value(), 0, 'wraps 15 -> 0');

  pulse(comps, wires, clk); pulse(comps, wires, clk);
  assert.equal(value(), 2);

  rst.state = 1; pulse(comps, wires, clk);
  assert.equal(value(), 0, 'reset sampled on the edge');
  rst.state = 1; pulse(comps, wires, clk);
  assert.equal(value(), 0, 'held reset keeps it cleared');
});

test('stepCircuit returns the same result shape as evaluate', () => {
  const a = comp('input', { state: 1 }); const led = comp('led');
  const wires = [wire(a.id, 0, led.id, 0)];
  const r = step([a, led], wires);
  assert.ok(r.outputs && r.wires && r.led);
  assert.equal(r.led[led.id], 1);
});

/* ---------------- truth tables ---------------- */
test('truth tables are generated for advanced and sequential components', () => {
  assert.equal(Logic.truthTable('mux2').rows.length, 8);
  assert.equal(Logic.truthTable('fulladder').rows.length, 8);
  assert.equal(Logic.truthTable('bcd7seg').rows.length, 16);
  assert.equal(Logic.truthTable('dflipflop').rows.length, 4);
  assert.equal(Logic.truthTable('jkflipflop').rows.length, 8);
  assert.ok(Logic.truthTable('alu4'));
});

test('circuit truth table enumerates a half adder', () => {
  const a = comp('input'), b = comp('input');
  const sum = comp('xor'), carry = comp('and');
  const ledS = comp('led'), ledC = comp('led');
  const wires = [
    wire(a.id, 0, sum.id, 0), wire(b.id, 0, sum.id, 1), wire(sum.id, 0, ledS.id, 0),
    wire(a.id, 0, carry.id, 0), wire(b.id, 0, carry.id, 1), wire(carry.id, 0, ledC.id, 0),
  ];
  const t = Logic.circuitTruthTable({ components: [a, b, sum, carry, ledS, ledC], wires }, { maxInputs: 4 });
  assert.equal(t.kind, 'ok');
  assert.equal(t.rows.length, 4);
  const byInputs = Object.fromEntries(t.rows.map(r => [r.inputs.join(''), r.outputs]));
  assert.deepEqual(byInputs['00'], [0, 0]);
  assert.deepEqual(byInputs['01'], [1, 0]);
  assert.deepEqual(byInputs['10'], [1, 0]);
  assert.deepEqual(byInputs['11'], [0, 1]);
});
