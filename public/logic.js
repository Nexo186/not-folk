/*
 * logic.js — shared simulation engine (UMD).
 * Used by the browser app AND the Node backend, so both agree on semantics.
 *
 * Circuit shape:
 *   { components: [ { id, type, x, y, state?, outCount?, label? } ],
 *     wires:      [ { fc, fp, tc, tp } ] }   // fc/fp = from comp/pin, tc/tp = to comp/pin
 * Values: 1 (HIGH), 0 (LOW), 'Z' (high-impedance / tri-state), null (unconnected)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Logic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var JUNCTION_SLOTS = 3;

  var TYPE_INFO = {
    and:        { in: 2, out: 1 },
    or:         { in: 2, out: 1 },
    not:        { in: 1, out: 1 },
    nand:       { in: 2, out: 1 },
    nor:        { in: 2, out: 1 },
    xor:        { in: 2, out: 1 },
    xnor:       { in: 2, out: 1 },
    buffer:     { in: 1, out: 1 },
    tristate:   { in: 2, out: 1 },
    comparator: { in: 2, out: 1 },
    mux2:       { in: 3, out: 1 },
    mux4:       { in: 6, out: 1 },
    demux2:     { in: 2, out: 2 },
    decoder2x4: { in: 2, out: 4 },
    halfadder:  { in: 2, out: 2 },
    fulladder:  { in: 3, out: 2 },
    bcd7seg:    { in: 4, out: 7 },
    alu4:       { in: 12, out: 6 },
    /* ---- sequential (clocked, rising edge) ---- */
    srflipflop: { in: 3, out: 2, seq: true },
    dflipflop:  { in: 2, out: 2, seq: true },
    tflipflop:  { in: 2, out: 2, seq: true },
    jkflipflop: { in: 3, out: 2, seq: true },
    register4:  { in: 5, out: 4, seq: true },
    counter4:   { in: 2, out: 4, seq: true },
    input:      { in: 0, out: 1 },
    clock:      { in: 0, out: 1 },
    led:        { in: 1, out: 0 },
    sevenseg:   { in: 7, out: 0 },
    junction:   { in: 1, out: JUNCTION_SLOTS, dynamic: true },
  };

  var GATES = ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'buffer', 'tristate', 'comparator',
               'mux2', 'mux4', 'demux2', 'decoder2x4', 'halfadder', 'fulladder'];

  function bit(v) { return v === 1 ? 1 : 0; }

  /* rendered output-slot count for a component */
  function outputCount(c) {
    var info = TYPE_INFO[c.type];
    if (!info) return 0;
    if (c.type === 'junction') {
      var used = c.outCount || 1;
      return Math.min(JUNCTION_SLOTS, used + 1); // one spare slot to branch from
    }
    return info.out;
  }

  function inputCount(c) {
    var info = TYPE_INFO[c.type];
    return info ? info.in : 0;
  }

  function readBitArray(v, n) { var a = []; v = v || []; for (var k = 0; k < n; k++) a[k] = bit(v[k]); return a; }

  /* combinational output values of a single component */
  function compute(c, i) {
    switch (c.type) {
      case 'and':        return [bit(i[0]) & bit(i[1])];
      case 'or':         return [bit(i[0]) | bit(i[1])];
      case 'not':        return [bit(i[0]) ^ 1];
      case 'nand':       return [(bit(i[0]) & bit(i[1])) ^ 1];
      case 'nor':        return [(bit(i[0]) | bit(i[1])) ^ 1];
      case 'xor':        return [bit(i[0]) ^ bit(i[1])];
      case 'xnor':       return [(bit(i[0]) ^ bit(i[1])) ^ 1];
      case 'buffer':     return [bit(i[0])];
      case 'tristate':   return [i[1] ? bit(i[0]) : 'Z'];
      case 'comparator': return [bit(i[0]) > bit(i[1]) ? 1 : 0];
      case 'mux2':       return [bit(i[2]) ? bit(i[1]) : bit(i[0])];                    // D0,D1,SEL -> OUT
      case 'mux4': {                                                                     // D0..D3,S0,S1 -> OUT
        var sel4 = bit(i[4]) + bit(i[5]) * 2;
        return [bit(i[sel4])];
      }
      case 'demux2': {                                                                   // D,SEL -> Y0,Y1
        var d = bit(i[0]), s = bit(i[1]);
        return [d && !s ? 1 : 0, d && s ? 1 : 0];
      }
      case 'decoder2x4': {                                                               // A0,A1 -> Y0..Y3 (one-hot)
        var a = bit(i[0]) + bit(i[1]) * 2;
        return [a === 0 ? 1 : 0, a === 1 ? 1 : 0, a === 2 ? 1 : 0, a === 3 ? 1 : 0];
      }
      case 'halfadder': {                                                                // A,B -> SUM,CARRY
        var ha = bit(i[0]) + bit(i[1]);
        return [ha % 2, ha >= 2 ? 1 : 0];
      }
      case 'fulladder': {                                                                // A,B,CIN -> SUM,COUT
        var fa = bit(i[0]) + bit(i[1]) + bit(i[2]);
        return [fa % 2, fa >= 2 ? 1 : 0];
      }
      case 'bcd7seg': {                                                                  // BCD(A0..A3) -> a,b,c,d,e,f,g ; invalid=blank
        var bd = bit(i[0]) + bit(i[1]) * 2 + bit(i[2]) * 4 + bit(i[3]) * 8;
        var SEG = [
          [1,1,1,1,1,1,0], // 0
          [0,1,1,0,0,0,0], // 1
          [1,1,0,1,1,0,1], // 2
          [1,1,1,1,0,0,1], // 3
          [0,1,1,0,0,1,1], // 4
          [1,0,1,1,0,1,1], // 5
          [1,0,1,1,1,1,1], // 6
          [1,1,1,0,0,0,0], // 7
          [1,1,1,1,1,1,1], // 8
          [1,1,1,1,0,1,1], // 9
        ];
        return bd < 10 ? SEG[bd].slice() : [0,0,0,0,0,0,0];
      }
      case 'alu4': {                                                                     // 4-bit ALU: A(4) B(4) S0 S1 S2 CIN -> F(4) COUT ZERO
        var a4 = bit(i[0]) + bit(i[1]) * 2 + bit(i[2]) * 4 + bit(i[3]) * 8;
        var b4 = bit(i[4]) + bit(i[5]) * 2 + bit(i[6]) * 4 + bit(i[7]) * 8;
        var sel = bit(i[8]) + bit(i[9]) * 2 + bit(i[10]) * 4;                            // S0 + S1*2 + S2*4
        var cin = bit(i[11]);
        var f = 0, cout = 0;
        switch (sel) {
          case 0: { var r0 = a4 + b4 + cin; f = r0 % 16; cout = r0 >= 16 ? 1 : 0; break; }      // ADD
          case 1: { var d1 = a4 - b4;       f = (d1 % 16 + 16) % 16; cout = d1 >= 0 ? 1 : 0; break; } // SUB (COUT=no borrow)
          case 2: f = a4 & b4; break;                                                        // AND
          case 3: f = a4 | b4; break;                                                        // OR
          case 4: f = a4 ^ b4; break;                                                        // XOR
          case 5: f = (~a4) & 15; break;                                                     // NOT A
          case 6: f = (a4 << 1) & 15; cout = (a4 & 8) ? 1 : 0; break;                        // SHL A
          case 7: f = a4 >> 1; cout = a4 & 1; break;                                         // SHR A
          default: f = 0;
        }
        var zero = f === 0 ? 1 : 0;
        return [f & 1, (f >> 1) & 1, (f >> 2) & 1, (f >> 3) & 1, cout, zero];
      }
      /* ---------- sequential outputs reflect stored internal state ---------- */
      case 'srflipflop':
      case 'dflipflop':
      case 'tflipflop':
      case 'jkflipflop': { var q = c.q ? 1 : 0; return [q, q ^ 1]; }
      case 'register4': { var rv = readBitArray(c.q, 4); return [rv[0], rv[1], rv[2], rv[3]]; }
      case 'counter4':  { var cv = readBitArray(c.q, 4); return [cv[0], cv[1], cv[2], cv[3]]; }
      case 'input':      return [c.state ? 1 : 0];
      case 'clock':      return [c.state ? 1 : 0];
      case 'led':        return [];
      case 'sevenseg':   return [];                                                       // 7 segment inputs, no outputs
      case 'junction':   return new Array(outputCount(c)).fill(bit(i[0]));
      default:           return [];
    }
  }

  /* inputs feeding component c, padded with null for unconnected pins */
  function inputVals(c, wires, out) {
    var n = inputCount(c);
    var arr = new Array(n).fill(null);
    for (var k = 0; k < wires.length; k++) {
      var w = wires[k];
      if (w.tc === c.id) {
        var src = out[w.fc];
        arr[w.tp] = src ? (src[w.fp] != null ? src[w.fp] : null) : null;
      }
    }
    return arr;
  }

  /*
   * Evaluate the whole circuit by iterating to a fixed point (feedback-safe).
   * Returns { outputs: {compId: [...]}, wires: [{fc,fp,tc,tp,value}], led: {ledId: value} }
   */
  function evaluate(circuit, maxIter, seed) {
    var comps = (circuit && circuit.components) || [];
    var wires = (circuit && circuit.wires) || [];
    var limit = maxIter || 80;

    /*
     * Optional `seed` = previous { compId: [values] } output map. Starting the
     * fixed-point iteration from the last known state lets feedback loops
     * (latches, cross-coupled gates) HOLD their state instead of converging to
     * an arbitrary fixed point; without a seed the result is deterministic.
     */
    var out = {};
    for (var a = 0; a < comps.length; a++) {
      var comp = comps[a], n = outputCount(comp);
      var prev = seed && seed[comp.id];
      var arr = new Array(n).fill(null);
      if (prev && Array.isArray(prev)) for (var s = 0; s < n && s < prev.length; s++) arr[s] = prev[s];
      out[comp.id] = arr;
    }

    for (var it = 0; it < limit; it++) {
      var changed = false;
      for (var b = 0; b < comps.length; b++) {
        var c = comps[b];
        var vals = compute(c, inputVals(c, wires, out));
        var cur = out[c.id];
        for (var i = 0; i < vals.length; i++) {
          if (cur[i] !== vals[i]) { cur[i] = vals[i]; changed = true; }
        }
      }
      if (!changed) break;
    }

    var wireValues = wires.map(function (w) {
      var src = out[w.fc];
      var value = (src && src[w.fp] != null) ? src[w.fp] : null;
      return { fc: w.fc, fp: w.fp, tc: w.tc, tp: w.tp, value: value };
    });

    var led = {};
    for (var d = 0; d < comps.length; d++) {
      if (comps[d].type === 'led') {
        var v = null;
        for (var e = 0; e < wireValues.length; e++) {
          if (wireValues[e].tc === comps[d].id && wireValues[e].tp === 0) { v = wireValues[e].value; break; }
        }
        led[comps[d].id] = v;
      }
    }

    return { outputs: out, wires: wireValues, led: led };
  }

  /* ---------------- clocked (sequential) stepping ---------------- */
  var SEQ = { srflipflop: 1, dflipflop: 1, tflipflop: 1, jkflipflop: 1, register4: 1, counter4: 1 };
  var CLK_IDX = { srflipflop: 2, dflipflop: 1, tflipflop: 1, jkflipflop: 2, register4: 4, counter4: 0 };

  /* next internal state for a sequential component on a rising clock edge */
  function nextQ(c, i) {
    var q = c.q ? 1 : 0;
    switch (c.type) {
      case 'dflipflop':  return bit(i[0]);                                  // D
      case 'srflipflop': {                                                  // S,R ; S=R=1 holds (invalid S=R=1 prohibited); S=R=0 holds
        var S = bit(i[0]), R = bit(i[1]);
        if (S && !R) return 1;
        if (!S && R) return 0;
        return q;
      }
      case 'tflipflop':  return bit(i[0]) ? (q ^ 1) : q;                    // T toggles
      case 'jkflipflop': {                                                  // J,K
        var J = bit(i[0]), K = bit(i[1]);
        if (J && K) return q ^ 1;
        if (J) return 1;
        if (K) return 0;
        return q;
      }
      case 'register4': {                                                   // D0..D3
        var v = [];
        for (var j = 0; j < 4; j++) v[j] = bit(i[j]);
        return v;
      }
      case 'counter4': {                                                    // CLK,RESET ; synchronous reset, else +1 mod 16
        if (bit(i[1])) return [0, 0, 0, 0];
        var cur = readBitArray(c.q, 4);
        var n = (cur[0] + cur[1] * 2 + cur[2] * 4 + cur[3] * 8 + 1) % 16;
        return [n & 1, (n >> 1) & 1, (n >> 2) & 1, (n >> 3) & 1];
      }
      default: return q;
    }
  }

  /*
   * One synchronous simulation step. Combinational settles to a fixed point,
   * then sequential components sample their (settled) inputs on rising clock
   * edges and commit new internal state; combinational settles again.
   * `comps` are mutated in place (fields `q`, `lastClk`); wires read-only.
   * Returns the same result shape as `evaluate`.
   */
  function stepCircuit(comps, wires, seed) {
    comps = comps || []; wires = wires || [];

    var pre = evaluate({ components: comps, wires: wires }, undefined, seed);
    var clkNow = {}, updates = [];

    for (var k = 0; k < comps.length; k++) {
      var c = comps[k]; if (!SEQ[c.type]) continue;
      var ins = inputVals(c, wires, pre.outputs);
      var clk = bit(ins[CLK_IDX[c.type]]);
      clkNow[c.id] = clk;
      var last = c.lastClk || 0;
      if (clk === 1 && last === 0) updates.push({ c: c, next: nextQ(c, ins) });
    }
    for (var u = 0; u < updates.length; u++) updates[u].c.q = updates[u].next;
    for (var m = 0; m < comps.length; m++) if (SEQ[comps[m].type]) comps[m].lastClk = clkNow[comps[m].id];

    // re-settle from the pre-edge state so latches keep their value
    return evaluate({ components: comps, wires: wires }, undefined, pre.outputs);
  }

  /*
 * Full-circuit truth table: enumerate every combination of input-switch
 * states and read each LED output.  Returns:
 *   { kind:'ok', inputs:[names], outputs:[names], rows:[{inputs:[1,0,...], outputs:[1,0,'Z',null,...], current}] }
 *   { kind:'empty-inputs' }                 - no switches
 *   { kind:'empty-outputs', inputs:n }      - no LEDs
 *   { kind:'too-many', inputs:n, max }      - n > maxInputs
 */
function circuitTruthTable(circuit, opts) {
  var maxInputs = (opts && opts.maxInputs) || 8;
  var comps = (circuit && circuit.components) || [];
  var wires = (circuit && circuit.wires) || [];

  function name(c, prefix, idx) {
    var s = (c.label || '').trim();
    return s || (prefix + (idx + 1));
  }
  function byId(a, b) { return (a.id || 0) - (b.id || 0); }

  var switches = comps.filter(function (c) { return c.type === 'input'; }).sort(byId);
  var outputs  = comps.filter(function (c) { return c.type === 'led'; }).sort(byId);

  if (!switches.length) return { kind: 'empty-inputs' };
  if (!outputs.length)  return { kind: 'empty-outputs', inputs: switches.length };
  if (switches.length > maxInputs) return { kind: 'too-many', inputs: switches.length, max: maxInputs };

  var n = switches.length;
  var inNames  = switches.map(function (c, i) { return name(c, 'SWITCH', i); });
  var outNames = outputs.map(function (c, i) { return name(c, 'LED', i); });
  var currentVector = switches.map(function (c) { return c.state ? 1 : 0; });
  var switchIdx = {};
  for (var s = 0; s < switches.length; s++) switchIdx[switches[s].id] = s;

  var rows = [];
  var total = 1 << n;
  for (var combo = 0; combo < total; combo++) {
    var bits = [];
    for (var j = 0; j < n; j++) bits[j] = (combo >> (n - 1 - j)) & 1;

    var testComps = comps.map(function (c) {
      var copy = {}; for (var k in c) copy[k] = c[k];
      if (c.type === 'input') {
        var si = switchIdx[c.id];
        copy.state = si == null ? (c.state ? 1 : 0) : bits[si];
      }
      return copy;
    });

    var result = evaluate({ components: testComps, wires: wires });
    var outVals = outputs.map(function (o) { var v = result.led[o.id]; return v == null ? null : v; });

    var current = true;
    for (var b = 0; b < n; b++) { if (currentVector[b] !== bits[b]) { current = false; break; } }

    rows.push({ inputs: bits, outputs: outVals, current: current });
  }

  return { kind: 'ok', inputs: inNames, outputs: outNames, rows: rows };
}

/* truth table for a gate type (for UI) */
  function truthTable(type) {
    var T = {
      and:        { title: 'AND',        cols: ['A', 'B', 'OUT'], rows: [[0,0,0],[0,1,0],[1,0,0],[1,1,1]] },
      or:         { title: 'OR',         cols: ['A', 'B', 'OUT'], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,1]] },
      nand:       { title: 'NAND',       cols: ['A', 'B', 'OUT'], rows: [[0,0,1],[0,1,1],[1,0,1],[1,1,0]] },
      nor:        { title: 'NOR',        cols: ['A', 'B', 'OUT'], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,0]] },
      xor:        { title: 'XOR',        cols: ['A', 'B', 'OUT'], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,0]] },
      xnor:       { title: 'XNOR',       cols: ['A', 'B', 'OUT'], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,1]] },
      not:        { title: 'NOT',        cols: ['A', 'OUT'],      rows: [[0,1],[1,0]] },
      buffer:     { title: 'BUFFER',     cols: ['A', 'OUT'],      rows: [[0,0],[1,1]] },
      tristate:   { title: 'TRI-STATE',  cols: ['EN', 'A', 'OUT'], rows: [[0,0,'Z'],[0,1,'Z'],[1,0,0],[1,1,1]] },
      comparator: { title: 'COMPARATOR', cols: ['A', 'B', 'A>B'], rows: [[0,0,0],[0,1,0],[1,0,1],[1,1,0]] },
      junction:   { title: 'JUNCTION',   cols: ['IN', 'OUT'],     rows: [[0,0],[1,1]] },
    };
    if (T[type]) return T[type];

    /* generated tables for multi-pin components */
    function enumRows(type, nIn) {
      var rows = [], total = 1 << nIn;
      for (var combo = 0; combo < total; combo++) {
        var bits = [];
        for (var j = 0; j < nIn; j++) bits[j] = (combo >> (nIn - 1 - j)) & 1;
        var out = compute({ type: type }, bits);
        rows.push(bits.concat(out));
      }
      return rows;
    }
    var EXTRA = {
      mux2: { title: 'MUX 2:1', cols: ['D0', 'D1', 'S', 'OUT'], rows: enumRows('mux2', 3) },
      mux4: { title: 'MUX 4:1', cols: ['D0', 'D1', 'D2', 'D3', 'S0', 'S1', 'OUT'], rows: enumRows('mux4', 6) },
      demux2: { title: 'DEMUX 1:2', cols: ['D', 'S', 'Y0', 'Y1'], rows: enumRows('demux2', 2) },
      decoder2x4: { title: 'DECODER 2→4', cols: ['A0', 'A1', 'Y0', 'Y1', 'Y2', 'Y3'], rows: enumRows('decoder2x4', 2) },
      halfadder: { title: 'HALF ADDER', cols: ['A', 'B', 'SUM', 'CARRY'], rows: enumRows('halfadder', 2) },
      fulladder: { title: 'FULL ADDER', cols: ['A', 'B', 'CIN', 'SUM', 'COUT'], rows: enumRows('fulladder', 3) },
      bcd7seg: { title: 'BCD→7-SEGMENT', cols: ['A0','A1','A2','A3','a','b','c','d','e','f','g'], rows: enumRows('bcd7seg', 4) },
      alu4: { title: 'ALU 4-BIT · operations', cols: ['S2 S1 S0', 'Op', 'F', 'COUT'], rows: [
        ['000', 'ADD',   'F = A + B + CIN', 'carry'],
        ['001', 'SUB',   'F = A − B',       'no borrow'],
        ['010', 'AND',   'F = A ∧ B',       '0'],
        ['011', 'OR',    'F = A ∨ B',       '0'],
        ['100', 'XOR',   'F = A ⊕ B',       '0'],
        ['101', 'NOT A', 'F = ¬A',          '0'],
        ['110', 'SHL',   'F = A << 1',      'A[3]'],
        ['111', 'SHR',   'F = A >> 1',      'A[0]'],
      ] },
      /* sequential characteristic tables (CLK = rising edge; Qn = current, Qn+1 = next) */
      dflipflop:  { title: 'D FLIP-FLOP',  cols: ['D', 'Qn', 'Qn+1'],         rows: [[0,0,0],[0,1,0],[1,0,1],[1,1,1]] },
      srflipflop: { title: 'SR FLIP-FLOP', cols: ['S','R','Qn','Qn+1'],       rows: [[0,0,0,0],[0,0,1,1],[0,1,0,0],[0,1,1,0],[1,0,0,1],[1,0,1,1],[1,1,0,0],[1,1,1,1]] },
      tflipflop:  { title: 'T FLIP-FLOP',  cols: ['T', 'Qn', 'Qn+1'],         rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,0]] },
      jkflipflop: { title: 'JK FLIP-FLOP', cols: ['J','K','Qn','Qn+1'],       rows: [[0,0,0,0],[0,0,1,1],[0,1,0,0],[0,1,1,0],[1,0,0,1],[1,0,1,1],[1,1,0,1],[1,1,1,0]] },
    };
    return EXTRA[type] || null;
  }

  return {
    TYPE_INFO: TYPE_INFO,
    GATES: GATES,
    JUNCTION_SLOTS: JUNCTION_SLOTS,
    bit: bit,
    outputCount: outputCount,
    inputCount: inputCount,
    compute: compute,
    evaluate: evaluate,
    stepCircuit: stepCircuit,
    SEQ: SEQ,
    truthTable: truthTable,
    circuitTruthTable: circuitTruthTable,
  };
});
