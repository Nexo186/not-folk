/* app.js — NOT FOLK frontend. Rendering + UI; simulation in shared logic.js */
(function () {
'use strict';

/* ============ tiny helpers ============ */
const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const svg = $('svg'), wrap = $('canvasWrap');
const Logic = window.Logic;
const API_BASE = window.API_BASE || 'http://127.0.0.1:3001';
const GRID = 24;

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
const bit = v => (v === 1 ? 1 : 0);

/* ============ component rendering defs ============ */
const SLOTS = [{ x: 22, y: 0 }, { x: 22, y: -16 }, { x: 22, y: 16 }];
const JLEADS = [[10, 0, 22, 0], [7, -7, 22, -16], [7, 7, 22, 16]];

/* shared renderer for small flip-flops: label, inNames, outNames, which input is CLK */
function ffRender(label, inNames, outNames, clkIdx) {
  var n = inNames.length, m = outNames.length;
  var inYs = n === 1 ? [0] : n === 2 ? [-14, 14] : [-18, 0, 18];
  var outYs = m === 1 ? [0] : m === 2 ? [-14, 14] : [-18, 0, 18];
  var s = '<rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>';
  for (var k = 0; k < n; k++) {
    var py = inYs[k];
    s += '<line class="lead" x1="-32" y1="' + py + '" x2="-44" y2="' + py + '"/>';
    s += '<text class="pinlabel" x="-50" y="' + (py + 3) + '">' + inNames[k] + '</text>';
  }
  for (var o = 0; o < m; o++) {
    var oy = outYs[o];
    s += '<line class="lead" x1="32" y1="' + oy + '" x2="44" y2="' + oy + '"/>';
    s += '<text class="pinlabel" x="50" y="' + (oy + 3) + '">' + outNames[o] + '</text>';
  }
  // rising-edge marker on CLK pin
  var cy = inYs[clkIdx] || 0;
  s += '<path class="chev" d="M -3 -4 L 3 0 L -3 4" transform="translate(-32,' + cy + ')"/>';
  s += '<text class="pinlabel" x="0" y="-2">' + label + '</text><text class="pinlabel" x="0" y="9">FF</text>';
  return s;
}

const DEFS = {
  and: { label: 'AND', hit: [-64, -38, 128, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-40" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-40" y1="16" x2="-58" y2="16"/><line class="lead" x1="36" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 L 6 -30 A 30 30 0 0 1 6 30 L -40 30 Z"/>` },
  or: { label: 'OR', hit: [-64, -38, 128, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-38" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-38" y1="16" x2="-58" y2="16"/><line class="lead" x1="14" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 Q -12 -30 14 0 Q -12 30 -40 30 Q -30 0 -40 -30 Z"/>` },
  not: { label: 'NOT', sub: 'Inverter', hit: [-50, -34, 112, 68],
    inputs: () => [{ x: -44, y: 0 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-30" y1="0" x2="-44" y2="0"/><line class="lead" x1="34" y1="0" x2="58" y2="0"/><use class="not-symbol" href="#not-gate" x="-34" y="-26" width="80" height="52"/>` },
  nand: { label: 'NAND', hit: [-64, -38, 128, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-40" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-40" y1="16" x2="-58" y2="16"/><line class="lead" x1="36" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 L 6 -30 A 30 30 0 0 1 6 30 L -40 30 Z"/><circle class="body" cx="45" cy="0" r="5"/>` },
  nor: { label: 'NOR', hit: [-64, -38, 128, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-38" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-38" y1="16" x2="-58" y2="16"/><line class="lead" x1="14" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 Q -12 -30 14 0 Q -12 30 -40 30 Q -30 0 -40 -30 Z"/><circle class="body" cx="45" cy="0" r="5"/>` },
  xor: { label: 'XOR', hit: [-66, -38, 132, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-42" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-42" y1="16" x2="-58" y2="16"/><line class="lead" x1="14" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 Q -12 -30 14 0 Q -12 30 -40 30 Q -30 0 -40 -30 Z"/><path class="body extra" d="M -48 -30 Q -38 0 -48 30"/>` },
  xnor: { label: 'XNOR', hit: [-66, -38, 132, 76],
    inputs: () => [{ x: -58, y: -16 }, { x: -58, y: 16 }], outputs: () => [{ x: 58, y: 0 }],
    draw: () => `<line class="lead" x1="-42" y1="-16" x2="-58" y2="-16"/><line class="lead" x1="-42" y1="16" x2="-58" y2="16"/><line class="lead" x1="14" y1="0" x2="58" y2="0"/><path class="body" d="M -40 -30 Q -12 -30 14 0 Q -12 30 -40 30 Q -30 0 -40 -30 Z"/><path class="body extra" d="M -48 -30 Q -38 0 -48 30"/><circle class="body" cx="45" cy="0" r="5"/>` },
  buffer: { label: 'Buffer', hit: [-50, -34, 108, 68],
    inputs: () => [{ x: -44, y: 0 }], outputs: () => [{ x: 54, y: 0 }],
    draw: () => `<line class="lead" x1="-30" y1="0" x2="-44" y2="0"/><line class="lead" x1="40" y1="0" x2="54" y2="0"/><path class="body" d="M -30 -26 L 40 0 L -30 26 Z"/>` },
  tristate: { label: 'Tri-State', sub: 'Buffer', hit: [-46, -30, 96, 76],
    inputs: () => [{ x: -40, y: 0 }, { x: 0, y: 34 }], outputs: () => [{ x: 46, y: 0 }],
    draw: () => `<line class="lead" x1="-26" y1="0" x2="-40" y2="0"/><line class="lead" x1="32" y1="0" x2="46" y2="0"/><line class="lead" x1="0" y1="12" x2="0" y2="34"/><path class="body" d="M -26 -22 L 32 0 L -26 22 Z"/><text class="pinlabel" x="14" y="38">EN</text>` },
  comparator: { label: 'Comparator', sub: 'A > B', hit: [-58, -38, 102, 76],
    inputs: () => [{ x: -48, y: -16 }, { x: -48, y: 16 }], outputs: () => [{ x: 44, y: 0 }],
    draw: () => `<line class="lead" x1="-34" y1="-16" x2="-48" y2="-16"/><line class="lead" x1="-34" y1="16" x2="-48" y2="16"/><line class="lead" x1="30" y1="0" x2="44" y2="0"/><path class="body" d="M -34 -30 L 30 0 L -34 30 Z"/><path class="chev" d="M -8 -11 L 4 0 L -8 11"/><text class="pinlabel" x="-50" y="-22">A</text><text class="pinlabel" x="-50" y="36">B</text>` },
  /* ---------- advanced combinational ---------- */
  mux2: { label: 'MUX 2:1', sub: 'Select', hit: [-52, -34, 96, 88],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }, { x: 0, y: 42 }], outputs: () => [{ x: 44, y: 0 }],
    draw: () => `
      <line class="lead" x1="-32" y1="-14" x2="-44" y2="-14"/><line class="lead" x1="-32" y1="14" x2="-44" y2="14"/>
      <line class="lead" x1="0" y1="28" x2="0" y2="42"/><line class="lead" x1="32" y1="0" x2="44" y2="0"/>
      <rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>
      <text class="pinlabel" x="-52" y="-10">D0</text><text class="pinlabel" x="-52" y="18">D1</text>
      <text class="pinlabel" x="0" y="50">S</text>
      <text class="pinlabel" x="0" y="3">MUX</text><text class="pinlabel" x="-24" y="-17">0</text><text class="pinlabel" x="-24" y="17">1</text>` },
  mux4: { label: 'MUX 4:1', hit: [-54, -44, 108, 94],
    inputs: () => [{ x: -48, y: -24 }, { x: -48, y: -8 }, { x: -48, y: 8 }, { x: -48, y: 24 }, { x: -12, y: 46 }, { x: 12, y: 46 }],
    outputs: () => [{ x: 48, y: 0 }],
    draw: () => `
      <line class="lead" x1="-36" y1="-24" x2="-48" y2="-24"/><line class="lead" x1="-36" y1="-8" x2="-48" y2="-8"/>
      <line class="lead" x1="-36" y1="8" x2="-48" y2="8"/><line class="lead" x1="-36" y1="24" x2="-48" y2="24"/>
      <line class="lead" x1="-12" y1="34" x2="-12" y2="46"/><line class="lead" x1="12" y1="34" x2="12" y2="46"/>
      <line class="lead" x1="36" y1="0" x2="48" y2="0"/>
      <rect class="body" x="-36" y="-34" width="72" height="68" rx="4"/>
      <text class="pinlabel" x="0" y="-2">MUX</text><text class="pinlabel" x="0" y="9">4:1</text>
      <text class="pinlabel" x="-52" y="-22">D0</text><text class="pinlabel" x="-52" y="-6">D1</text><text class="pinlabel" x="-52" y="10">D2</text><text class="pinlabel" x="-52" y="26">D3</text>
      <text class="pinlabel" x="-12" y="42">S0</text><text class="pinlabel" x="12" y="42">S1</text>` },
  demux2: { label: 'DEMUX 1:2', sub: 'Route', hit: [-52, -34, 96, 88],
    inputs: () => [{ x: -44, y: 0 }, { x: 0, y: 42 }], outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => `
      <line class="lead" x1="-32" y1="0" x2="-44" y2="0"/>
      <line class="lead" x1="0" y1="28" x2="0" y2="42"/>
      <line class="lead" x1="32" y1="-14" x2="44" y2="-14"/><line class="lead" x1="32" y1="14" x2="44" y2="14"/>
      <rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>
      <text class="pinlabel" x="0" y="3">DEMUX</text><text class="pinlabel" x="-52" y="4">D</text>
      <text class="pinlabel" x="0" y="50">S</text><text class="pinlabel" x="50" y="-10">Y0</text><text class="pinlabel" x="50" y="18">Y1</text>
      <text class="pinlabel" x="-24" y="-17">0</text><text class="pinlabel" x="-24" y="17">1</text>` },
  decoder2x4: { label: 'Decoder 2→4', hit: [-52, -40, 108, 80],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }],
    outputs: () => [{ x: 44, y: -24 }, { x: 44, y: -8 }, { x: 44, y: 8 }, { x: 44, y: 24 }],
    draw: () => `
      <line class="lead" x1="-32" y1="-14" x2="-44" y2="-14"/><line class="lead" x1="-32" y1="14" x2="-44" y2="14"/>
      <line class="lead" x1="32" y1="-24" x2="44" y2="-24"/><line class="lead" x1="32" y1="-8" x2="44" y2="-8"/>
      <line class="lead" x1="32" y1="8" x2="44" y2="8"/><line class="lead" x1="32" y1="24" x2="44" y2="24"/>
      <rect class="body" x="-32" y="-34" width="64" height="68" rx="4"/>
      <text class="pinlabel" x="0" y="-2">DEC</text><text class="pinlabel" x="0" y="9">2→4</text>
      <text class="pinlabel" x="-50" y="-10">A0</text><text class="pinlabel" x="-50" y="18">A1</text>
      <text class="pinlabel" x="49" y="-21">Y0</text><text class="pinlabel" x="49" y="-5">Y1</text><text class="pinlabel" x="49" y="11">Y2</text><text class="pinlabel" x="49" y="27">Y3</text>` },
  halfadder: { label: 'Half Adder', hit: [-52, -34, 96, 68],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }], outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => `
      <line class="lead" x1="-32" y1="-14" x2="-44" y2="-14"/><line class="lead" x1="-32" y1="14" x2="-44" y2="14"/>
      <line class="lead" x1="32" y1="-14" x2="44" y2="-14"/><line class="lead" x1="32" y1="14" x2="44" y2="14"/>
      <rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>
      <text class="pinlabel" x="0" y="-2">ADD</text><text class="pinlabel" x="0" y="9">½</text>
      <text class="pinlabel" x="-50" y="-10">A</text><text class="pinlabel" x="-50" y="18">B</text>
      <text class="pinlabel" x="50" y="-10">S</text><text class="pinlabel" x="50" y="18">C</text>` },
  fulladder: { label: 'Full Adder', hit: [-52, -34, 96, 68],
    inputs: () => [{ x: -44, y: -18 }, { x: -44, y: 0 }, { x: -44, y: 18 }], outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => `
      <line class="lead" x1="-32" y1="-18" x2="-44" y2="-18"/><line class="lead" x1="-32" y1="0" x2="-44" y2="0"/><line class="lead" x1="-32" y1="18" x2="-44" y2="18"/>
      <line class="lead" x1="32" y1="-14" x2="44" y2="-14"/><line class="lead" x1="32" y1="14" x2="44" y2="14"/>
      <rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>
      <text class="pinlabel" x="0" y="-2">ADD</text><text class="pinlabel" x="0" y="9">FULL</text>
      <text class="pinlabel" x="-50" y="-15">A</text><text class="pinlabel" x="-50" y="4">B</text><text class="pinlabel" x="-50" y="21">CIN</text>
      <text class="pinlabel" x="50" y="-10">SUM</text><text class="pinlabel" x="50" y="18">COUT</text>` },
  /* ---------- BCD -> 7-segment decoder ---------- */
  bcd7seg: { label: 'BCD→7-Seg', sub: 'Decoder', hit: [-56, -34, 104, 68],
    inputs: () => [{ x: -48, y: -18 }, { x: -48, y: -6 }, { x: -48, y: 6 }, { x: -48, y: 18 }],
    outputs: () => ['a','b','c','d','e','f','g'].map((n, i) => ({ x: 48, y: -24 + i * 8 })),
    draw: () => `
      <line class="lead" x1="-32" y1="-18" x2="-48" y2="-18"/><line class="lead" x1="-32" y1="-6" x2="-48" y2="-6"/>
      <line class="lead" x1="-32" y1="6" x2="-48" y2="6"/><line class="lead" x1="-32" y1="18" x2="-48" y2="18"/>
      ${[0,1,2,3,4,5,6].map(i => `<line class="lead" x1="32" y1="${-24 + i * 8}" x2="48" y2="${-24 + i * 8}"/>`).join('')}
      <rect class="body" x="-32" y="-28" width="64" height="56" rx="4"/>
      <text class="pinlabel" x="0" y="-2">BCD</text><text class="pinlabel" x="0" y="9">7-SEG</text>
      <text class="pinlabel" x="-54" y="-15">A0</text><text class="pinlabel" x="-54" y="-3">A1</text><text class="pinlabel" x="-54" y="9">A2</text><text class="pinlabel" x="-54" y="21">A3</text>
      ${['a','b','c','d','e','f','g'].map((n, i) => `<text class="pinlabel" x="54" y="${-24 + i * 8 + 3}">${n}</text>`).join('')}` },
  /* ---------- 4-bit ALU ---------- */
  alu4: { label: 'ALU 4-Bit', sub: 'F=A?B', hit: [-56, -54, 112, 108],
    inputs: () => { const p = []; for (let k = 0; k < 12; k++) p.push({ x: -48, y: -44 + k * 8 }); return p; },
    outputs: () => [{ x: 48, y: -24 }, { x: 48, y: -12 }, { x: 48, y: 0 }, { x: 48, y: 12 }, { x: 48, y: 30 }, { x: 48, y: 42 }],
    draw: () => {
      const inNames = ['A0','A1','A2','A3','B0','B1','B2','B3','S0','S1','S2','CIN'];
      const outNames = ['F0','F1','F2','F3','COUT','ZERO'];
      let s = '<rect class="body" x="-48" y="-52" width="96" height="104" rx="4"/>';
      for (let k = 0; k < 12; k++) {
        const py = -44 + k * 8;
        s += `<line class="lead" x1="-48" y1="${py}" x2="-58" y2="${py}"/>`;
        s += `<text class="pinlabel" x="-54" y="${py + 3}">${inNames[k]}</text>`;   // note: labels extend left; hit box pads
      }
      const outYs = [-24, -12, 0, 12, 30, 42];
      for (let k = 0; k < 6; k++) {
        s += `<line class="lead" x1="48" y1="${outYs[k]}" x2="58" y2="${outYs[k]}"/>`;
        s += `<text class="pinlabel" x="54" y="${outYs[k] + 3}">${outNames[k]}</text>`;
      }
      s += `<text class="pinlabel" x="0" y="-6">ALU4</text>`;
      s += `<text class="pinlabel" x="0" y="5" style="font-size:7px">000+ 001− 010∧ 011∨</text>`;
      s += `<text class="pinlabel" x="0" y="14" style="font-size:7px">100⊕ 101¬ 110« 111»</text>`;
      return s;
    } },
  /* ---------- sequential: flip-flops ---------- */
  srflipflop: { label: 'SR Flip-Flop', hit: [-52, -36, 104, 72],
    inputs: () => [{ x: -44, y: -18 }, { x: -44, y: 0 }, { x: -44, y: 18 }],
    outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => ffRender('SR', ['S', 'R', 'CLK'], ['Q', 'QN'], 2) },
  dflipflop: { label: 'D Flip-Flop', hit: [-52, -36, 104, 72],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }],
    outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => ffRender('D', ['D', 'CLK'], ['Q', 'QN'], 1) },
  tflipflop: { label: 'T Flip-Flop', hit: [-52, -36, 104, 72],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }],
    outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => ffRender('T', ['T', 'CLK'], ['Q', 'QN'], 1) },
  jkflipflop: { label: 'JK Flip-Flop', hit: [-52, -36, 104, 72],
    inputs: () => [{ x: -44, y: -18 }, { x: -44, y: 0 }, { x: -44, y: 18 }],
    outputs: () => [{ x: 44, y: -14 }, { x: 44, y: 14 }],
    draw: () => ffRender('JK', ['J', 'K', 'CLK'], ['Q', 'QN'], 2) },
  /* ---------- 4-bit register ---------- */
  register4: { label: 'Register 4-Bit', hit: [-56, -52, 112, 116],
    inputs: () => [{ x: -48, y: -30 }, { x: -48, y: -10 }, { x: -48, y: 10 }, { x: -48, y: 30 }, { x: 0, y: 52 }],
    outputs: () => [{ x: 48, y: -30 }, { x: 48, y: -10 }, { x: 48, y: 10 }, { x: 48, y: 30 }],
    draw: () => {
      let s = '<rect class="body" x="-48" y="-44" width="96" height="88" rx="4"/>';
      for (let k = 0; k < 4; k++) {
        const py = -30 + k * 20;
        s += `<line class="lead" x1="-48" y1="${py}" x2="-58" y2="${py}"/>`;
        s += `<line class="lead" x1="48" y1="${py}" x2="58" y2="${py}"/>`;
        s += `<text class="pinlabel" x="-54" y="${py + 3}">D${k}</text><text class="pinlabel" x="54" y="${py + 3}">Q${k}</text>`;
      }
      s += `<line class="lead" x1="0" y1="44" x2="0" y2="52"/>`;
      s += `<path class="chev" d="M -3 -4 L 3 0 L -3 4" transform="translate(0,44)"/>`;
      s += `<text class="pinlabel" x="8" y="51">CLK</text><text class="pinlabel" x="0" y="-2">REG</text><text class="pinlabel" x="0" y="9">4-BIT</text>`;
      return s;
    } },
  /* ---------- 4-bit counter ---------- */
  counter4: { label: 'Counter 4-Bit', hit: [-52, -42, 104, 92],
    inputs: () => [{ x: -44, y: -14 }, { x: -44, y: 14 }],
    outputs: () => [{ x: 44, y: -24 }, { x: 44, y: -8 }, { x: 44, y: 8 }, { x: 44, y: 24 }],
    draw: () => `
      <rect class="body" x="-40" y="-34" width="80" height="68" rx="4"/>
      <line class="lead" x1="-40" y1="-14" x2="-44" y2="-14"/><line class="lead" x1="-40" y1="14" x2="-44" y2="14"/>
      ${[0,1,2,3].map(k => `<line class="lead" x1="40" y1="${-24 + k * 16}" x2="44" y2="${-24 + k * 16}"/>`).join('')}
      <path class="chev" d="M -3 -4 L 3 0 L -3 4" transform="translate(-40,-14)"/>
      <text class="pinlabel" x="-50" y="-11">CLK</text><text class="pinlabel" x="-50" y="17">RST</text>
      <text class="pinlabel" x="0" y="-2">CTR</text><text class="pinlabel" x="0" y="9">4-BIT</text>
      ${['Q0','Q1','Q2','Q3'].map((n, k) => `<text class="pinlabel" x="50" y="${-24 + k * 16 + 3}">${n}</text>`).join('')}` },
  /* ---------- output ---------- */
  sevenseg: { label: '7-Segment Display', sub: 'a–g', hit: [-52, -34, 80, 68],
    inputs: () => ['a','b','c','d','e','f','g'].map((n, i) => ({ x: -48, y: -24 + i * 8 })),
    outputs: () => [],
    draw: () => {
      const W = 36, H = 56, sx = -18, sy = -28, k = 5;
      const segs = [
        ['a', sx + k, sy, W - 2 * k, k],
        ['b', sx + W - k, sy + k, k, H / 2 - k],
        ['c', sx + W - k, sy + H / 2, k, H / 2 - k],
        ['d', sx + k, sy + H - k, W - 2 * k, k],
        ['e', sx, sy + H / 2, k, H / 2 - k],
        ['f', sx, sy + k, k, H / 2 - k],
        ['g', sx + k, sy + H / 2 - k / 2, W - 2 * k, k],
      ];
      let s = '';
      // leads + pin labels
      const names = ['a','b','c','d','e','f','g'];
      for (let i = 0; i < 7; i++) {
        const py = -24 + i * 8;
        s += `<line class="lead" x1="-36" y1="${py}" x2="-48" y2="${py}"/>`;
        s += `<text class="pinlabel" x="-52" y="${py + 3}">${names[i]}</text>`;
      }
      s += `<rect class="shell" x="${sx}" y="${sy}" width="${W}" height="${H}" rx="4"/>`;
      for (const [name, x, y, w, h] of segs) s += `<rect class="seg7 seg-${name}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
      return s;
    } },
  /* ---------- clock source ---------- */
  clock: { label: 'Clock', sub: 'CLK', hit: [-40, -30, 88, 60],
    inputs: () => [], outputs: () => [{ x: 44, y: 0 }],
    draw: () => `
      <rect class="body" x="-32" y="-22" width="60" height="44" rx="4"/>
      <path class="chev" d="M -24 8 L -24 -8 L -14 -8 L -14 8 L -4 8 L -4 -8 L 6 -8 L 6 8" fill="none" stroke="currentColor"/>
      <line class="lead" x1="28" y1="0" x2="44" y2="0"/>` },
  input: { label: 'Switch', sub: '0 / 1', hit: [-48, -28, 108, 56],
    inputs: () => [], outputs: () => [{ x: 52, y: 0 }],
    draw: (c) => `<line class="lead" x1="40" y1="0" x2="52" y2="0"/><rect class="body sw" x="-40" y="-22" width="80" height="44" rx="8"/><rect class="track" x="-20" y="-8" width="40" height="16" rx="8"/><text class="swlabel" x="-30" y="3.5">0</text><text class="swlabel" x="30" y="3.5">1</text><circle class="knob" cx="${c.state ? 12 : -12}" cy="0" r="7.5"/>` },
  led: { label: 'LED', sub: 'Indicator', hit: [-38, -28, 64, 56],
    inputs: () => [{ x: -32, y: 0 }], outputs: () => [],
    draw: () => `<line class="lead" x1="-20" y1="0" x2="-32" y2="0"/><circle class="shell" r="20"/><circle class="lens" r="12"/>` },
  junction: { label: 'Junction', sub: 'Node', hit: [-30, -24, 60, 48],
    inputs: () => [{ x: -22, y: 0 }], outputs: (c) => SLOTS.slice(0, Logic.outputCount(c)),
    draw: (c) => {
      let s = `<line class="lead" x1="-10" y1="0" x2="-22" y2="0"/>`;
      const n = Logic.outputCount(c);
      for (let i = 0; i < n; i++) s += `<line class="lead" x1="${JLEADS[i][0]}" y1="${JLEADS[i][1]}" x2="${JLEADS[i][2]}" y2="${JLEADS[i][3]}"/>`;
      return s + `<circle class="body" r="10"/>`;
    } },
};

const GATE_ORDER = ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'buffer', 'tristate', 'comparator'];

/* ============ state ============ */
const S = {
  comps: [], wires: [], nextId: 1,
  tool: 'select', sel: null, snap: true,
  view: { k: 1, ox: 0, oy: 0 },
  animOn: true, dirty: true,
  pending: null, drag: null, pan: null,
  pulses: new Map(), out: {}, led: {},
};
let selBox = null;

const layers = {
  wireVis: $('wireVisLayer'), wireHit: $('wireHitLayer'), comps: $('compLayer'),
  pulses: $('pulseLayer'), pending: $('pendingLayer'), values: $('valueLayer'), sel: $('selLayer'),
};
const compById = id => S.comps.find(c => c.id === id);
const snap = v => (S.snap ? Math.round(v / GRID) * GRID : Math.round(v));

/* ============ camera ============ */
function applyView() {
  const r = wrap.getBoundingClientRect();
  const w = r.width / S.view.k, h = r.height / S.view.k;
  svg.setAttribute('viewBox', `${S.view.ox} ${S.view.oy} ${w} ${h}`);
  for (const id of ['bgBase', 'bgGrid']) {
    const n = $(id);
    n.setAttribute('x', S.view.ox); n.setAttribute('y', S.view.oy);
    n.setAttribute('width', w); n.setAttribute('height', h);
  }
  $('zoomPct').textContent = Math.round(S.view.k * 100) + '%';
  $('statZoom').textContent = Math.round(S.view.k * 100) + '%';
}
function toWorld(e) {
  const r = svg.getBoundingClientRect();
  return { x: S.view.ox + (e.clientX - r.left) / S.view.k, y: S.view.oy + (e.clientY - r.top) / S.view.k };
}
function centerView() {
  const r = wrap.getBoundingClientRect();
  if (!S.comps.length) { S.view.k = 1; S.view.ox = 0; S.view.oy = 0; applyView(); return; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of S.comps) {
    const h = DEFS[c.type].hit, mx = mX(c), my = mY(c);
    const ax = c.x + mx * h[0], bx = c.x + mx * (h[0] + h[2]);
    const ay = c.y + my * h[1], by = c.y + my * (h[1] + h[3]);
    x0 = Math.min(x0, ax, bx); y0 = Math.min(y0, ay, by);
    x1 = Math.max(x1, ax, bx); y1 = Math.max(y1, ay, by);
  }
  const pad = 80, bw = (x1 - x0) + pad * 2, bh = (y1 - y0) + pad * 2;
  S.view.k = Math.min(Math.max(Math.min(r.width / bw, r.height / bh, 1.4), .25), 3);
  S.view.ox = (x0 + x1) / 2 - r.width / (2 * S.view.k);
  S.view.oy = (y0 + y1) / 2 - r.height / (2 * S.view.k);
  applyView();
}
function zoomAt(factor, cx, cy) {
  const r = svg.getBoundingClientRect();
  const wx = S.view.ox + (cx - r.left) / S.view.k, wy = S.view.oy + (cy - r.top) / S.view.k;
  S.view.k = Math.min(3, Math.max(.25, S.view.k * factor));
  S.view.ox = wx - (cx - r.left) / S.view.k; S.view.oy = wy - (cy - r.top) / S.view.k;
  applyView();
}

/* ============ component rendering ============ */
/* mirroring: mx/my are -1 or 1; the drawing group is scaled and text is counter-transformed */
function mX(c) { return c && c.mx === -1 ? -1 : 1; }
function mY(c) { return c && c.my === -1 ? -1 : 1; }
function pinWorld(c, p) { return { x: c.x + mX(c) * p.x, y: c.y + mY(c) * p.y }; }
function compTransform(c) {
  const mx = mX(c), my = mY(c);
  return `translate(${c.x},${c.y})` + (mx !== 1 || my !== 1 ? ` scale(${mx},${my})` : '');
}
function mirrorText(t, mx, my) {
  if (mx === 1 && my === 1) return;
  const x = +t.getAttribute('x') || 0, y = +t.getAttribute('y') || 0;
  t.setAttribute('transform', `translate(${mx === 1 ? 0 : 2 * x},${my === 1 ? 0 : 2 * y}) scale(${mx},${my})`);
}
function pinHtml(cid, i, dir, p) {
  return `<circle class="pin halo ${dir}" data-c="${cid}" data-i="${i}" data-d="${dir}" cx="${p.x}" cy="${p.y}" r="11"/><circle class="pin dot ${dir}" cx="${p.x}" cy="${p.y}" r="4"/>`;
}
function pinsMarkup(c) {
  const d = DEFS[c.type]; let s = '';
  d.inputs(c).forEach((p, i) => { s += pinHtml(c.id, i, 'in', p); });
  d.outputs(c).forEach((p, i) => { s += pinHtml(c.id, i, 'out', p); });
  return s;
}
function buildComp(c) {
  const d = DEFS[c.type]; const h = d.hit;
  const mx = mX(c), my = mY(c);
  const g = el('g', { class: 'comp', 'data-id': c.id, transform: compTransform(c) }, layers.comps);
  g.innerHTML = d.draw(c) + `<rect class="hit" x="${h[0]}" y="${h[1]}" width="${h[2]}" height="${h[3]}"/>` + pinsMarkup(c) +
    `<text class="comp-label" x="0" y="${h[1] + h[3] + 13}">${escapeXml(c.label || defaultLabel(c))}</text>`;
  if (mx !== 1 || my !== 1) g.querySelectorAll('text').forEach(t => mirrorText(t, mx, my));
  if (c.type === 'input' && c.state) g.classList.add('swOn');
  c.el = g;
}
function escapeXml(s) { return String(s).replace(/[<>&"']/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[m])); }
function defaultLabel(c) { return c.type === 'input' ? 'SWITCH' : c.type === 'led' ? 'LED' : DEFS[c.type].label; }
function rebuildComp(c) { if (c.el) c.el.remove(); buildComp(c); refreshWiresOf(c.id); if (S.sel === c.id) updateSel(); }
function addComp(type, x, y, extra) {
  const c = Object.assign({ id: S.nextId++, type, x: snap(x), y: snap(y) }, extra || {});
  if (c.type === 'junction' && c.outCount == null) c.outCount = 1;
  S.comps.push(c); buildComp(c); S.dirty = true; updateEmpty(); saveDraft(); return c;
}

/* ============ wires ============ */
function wireRoute(x1, y1, x2, y2) { const mx = (x1 + x2) / 2; return `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`; }
function refreshWire(w) {
  const a = compById(w.fc), b = compById(w.tc); if (!a || !b) return;
  const pa = DEFS[a.type].outputs(a)[w.fp], pb = DEFS[b.type].inputs(b)[w.tp]; if (!pa || !pb) return;
  const wa = pinWorld(a, pa), wb = pinWorld(b, pb);
  w.d = wireRoute(wa.x, wa.y, wb.x, wb.y);
  w.el.setAttribute('d', w.d); w.hit.setAttribute('d', w.d);
  try { w.len = w.el.getTotalLength(); } catch (e) { w.len = 0; }
}
function refreshWiresOf(cid) { for (const w of S.wires) if (w.fc === cid || w.tc === cid) refreshWire(w); }
function mkWireEls(w) {
  w.el = el('path', { class: 'wire', 'data-w': w.id }, layers.wireVis);
  w.hit = el('path', { class: 'whit', 'data-w': w.id }, layers.wireHit);
}
function addWire(fc, fp, tc, tp) {
  if (fc === tc) return;
  const from = compById(fc), to = compById(tc); if (!from || !to) return;
  if (DEFS[from.type].outputs(from)[fp] == null) return;
  if (DEFS[to.type].inputs(to)[tp] == null) return;
  record();
  if (from.type === 'junction' && fp >= (from.outCount || 1)) { from.outCount = fp + 1; rebuildComp(from); }
  for (const old of S.wires.filter(w => w.tc === tc && w.tp === tp)) removeWireObjs(old);
  S.wires = S.wires.filter(w => !(w.tc === tc && w.tp === tp));
  const w = { id: S.nextId++, fc, fp, tc, tp, value: null };
  mkWireEls(w); S.wires.push(w); refreshWire(w); S.dirty = true; renderInspector(); renderStatus(); saveDraft();
}
function removeWireObjs(w) {
  if (w.el) w.el.remove(); if (w.hit) w.hit.remove();
  const p = S.pulses.get(w.id); if (p) { if (p.dot) p.dot.remove(); S.pulses.delete(w.id); }
}
function deleteWire(id) {
  const w = S.wires.find(w => w.id === id); if (!w) return; record();
  removeWireObjs(w); S.wires = S.wires.filter(w => w.id !== id);
  const j = compById(w.fc);
  if (j && j.type === 'junction') {
    let max = -1; for (const x of S.wires) if (x.fc === j.id) max = Math.max(max, x.fp);
    const need = Math.max(1, max + 1); if (need !== j.outCount) { j.outCount = need; rebuildComp(j); }
  }
  S.dirty = true; renderInspector(); renderStatus(); saveDraft();
}
function deleteComp(id) {
  const c = compById(id); if (!c) return; record();
  for (const w of S.wires.filter(w => w.fc === id || w.tc === id)) removeWireObjs(w);
  S.wires = S.wires.filter(w => w.fc !== id && w.tc !== id);
  S.comps = S.comps.filter(c => c.id !== id); if (c.el) c.el.remove();
  if (S.sel === id) { S.sel = null; updateSel(); }
  S.dirty = true; updateEmpty(); renderInspector(); renderStatus(); saveDraft();
}

/* ============ simulation ============ */
function serializeCircuit() {
  return {
    components: S.comps.map(c => ({ id: c.id, type: c.type, x: c.x, y: c.y, state: c.state ? 1 : 0, outCount: c.outCount || 1, label: c.label || undefined, q: c.q, lastClk: c.lastClk || 0, mx: mX(c), my: mY(c) })),
    wires: S.wires.map(w => ({ fc: w.fc, fp: w.fp, tc: w.tc, tp: w.tp })),
  };
}
function evaluate() {
  // pure combinational networks settle; clocked components step on rising edges
  const wireList = S.wires.map(w => ({ fc: w.fc, fp: w.fp, tc: w.tc, tp: w.tp }));
  const res = Logic.stepCircuit
    ? Logic.stepCircuit(S.comps, wireList, S.out)
    : Logic.evaluate(serializeCircuit());
  S.out = res.outputs; S.led = res.led;
  S.wires.forEach((w, i) => { w.value = res.wires[i] ? res.wires[i].value : null; });
}

/* value feeding input pin `tp` of component `c`, or null */
function inputVal(c, tp) { for (const w of S.wires) if (w.tc === c.id && w.tp === tp) return w.value; return null; }

/* ============ frame loop ============ */
let lastT = 0;
let lastClock = 0;
const CLOCK_PERIOD = 600;   // ms per half-cycle for Clock components

function tickClocks(t) {
  if (t - lastClock < CLOCK_PERIOD) return;
  lastClock = t;
  let any = false;
  for (const c of S.comps) if (c.type === 'clock') { c.state = c.state ? 0 : 1; any = true; }
  if (any) S.dirty = true;
}
function tick(t) {
  const dt = Math.min(60, (t - lastT) || 16); lastT = t;
  tickClocks(t);
  if (S.dirty) { evaluate(); S.dirty = false; renderStatus(); }
  for (const w of S.wires) {
    const on = w.value === 1;
    w.el.classList.toggle('on', on);
    w.el.classList.toggle('z', w.value === 'Z');
    let p = S.pulses.get(w.id);
    if (on && S.animOn && w.len > 0) {
      if (!p) { p = { t: Math.random(), dot: el('circle', { class: 'pulse', r: 3 }, layers.pulses) }; S.pulses.set(w.id, p); }
      p.t = (p.t + dt / 850) % 1;
      const pt = w.el.getPointAtLength(p.t * w.len);
      p.dot.setAttribute('cx', pt.x); p.dot.setAttribute('cy', pt.y); p.dot.style.display = '';
    } else if (p) p.dot.style.display = 'none';
  }
  for (const c of S.comps) {
    if (c.type === 'led') c.el.classList.toggle('lit', S.led[c.id] === 1);
    if (c.type === 'sevenseg') {
      const NAMES = ['a','b','c','d','e','f','g'];
      for (let s = 0; s < 7; s++) {
        const on = inputVal(c, s) === 1;
        const seg = c.el.querySelector('.seg-' + NAMES[s]);
        if (seg) seg.classList.toggle('on', on);
      }
    }
  }
  updateValueLabels();
  if (settings.minimap && t - lastMinimap > 250) { lastMinimap = t; renderMinimap(); }
  updateInspectorLive();
  requestAnimationFrame(tick);
}

/* ============ selection ============ */
function updateSel() {
  const c = compById(S.sel);
  if (!c) { selBox.style.display = 'none'; return; }
  const h = DEFS[c.type].hit, m = 7;
  selBox.setAttribute('x', h[0] - m); selBox.setAttribute('y', h[1] - m);
  selBox.setAttribute('width', h[2] + m * 2); selBox.setAttribute('height', h[3] + m * 2 + 16);
  selBox.setAttribute('transform', compTransform(c));
  selBox.style.display = '';
}

/* ============ history (undo/redo) ============ */
let history = [], hidx = -1, restoring = false;
function snapshot() { return JSON.stringify(serializeCircuit()); }
function resetHistory() { history = [snapshot()]; hidx = 0; syncHistoryButtons(); }
function record() { if (restoring) return; history = history.slice(0, hidx + 1); history.push(snapshot()); if (history.length > 120) history.shift(); hidx = history.length - 1; syncHistoryButtons(); }
function undo() {
  if (hidx <= 0) return;
  const cur = snapshot();                 // live post-change state, saved for redo
  hidx--; restore(history[hidx]);
  history[hidx + 1] = cur;
  syncHistoryButtons();
}
function redo() { if (hidx >= history.length - 1) return; hidx++; restore(history[hidx]); syncHistoryButtons(); }
function restore(json) { restoring = true; try { loadCircuit(JSON.parse(json), { recordHistory: false }); } finally { restoring = false; syncHistoryButtons(); } saveDraft(); }
function syncHistoryButtons() { $('undoBtn').disabled = hidx <= 0; $('redoBtn').disabled = hidx >= history.length - 1; }

/* ============ load circuit into canvas ============ */
function loadCircuit(circuit, opts) {
  opts = opts || {};
  for (const c of S.comps) if (c.el) c.el.remove();
  for (const w of S.wires) removeWireObjs(w);
  S.comps = []; S.wires = []; S.sel = null; S.pulses.clear(); S.pending = null; layers.pending.innerHTML = '';

  let maxId = 0;
  const idMap = new Map();
  (circuit.components || []).forEach((rc, idx) => {
    const c = { id: rc.id != null ? rc.id : idx + 1, type: rc.type, x: rc.x || 0, y: rc.y || 0, state: rc.state ? 1 : 0, outCount: rc.outCount || 1, label: rc.label || undefined, q: rc.q, lastClk: rc.lastClk || 0, mx: rc.mx === -1 ? -1 : 1, my: rc.my === -1 ? -1 : 1 };
    idMap.set(rc.id != null ? rc.id : idx + 1, c.id);
    S.comps.push(c); maxId = Math.max(maxId, c.id);
  });
  // normalize junction outCounts from wires
  for (const rw of (circuit.wires || [])) {
    const from = compById(idMap.get(rw.fc) != null ? idMap.get(rw.fc) : rw.fc);
    if (from && from.type === 'junction') from.outCount = Math.max(from.outCount || 1, (rw.fp || 0) + 1);
  }
  S.nextId = maxId + 1;
  for (const c of S.comps) buildComp(c);
  for (const rw of (circuit.wires || [])) {
    const fc = idMap.has(rw.fc) ? idMap.get(rw.fc) : rw.fc;
    const tc = idMap.has(rw.tc) ? idMap.get(rw.tc) : rw.tc;
    if (!compById(fc) || !compById(tc)) continue;
    const w = { id: S.nextId++, fc, fp: rw.fp || 0, tc, tp: rw.tp || 0, value: null };
    mkWireEls(w); S.wires.push(w);
  }
  for (const w of S.wires) refreshWire(w);
  S.dirty = true; updateEmpty(); renderInspector(); renderStatus();
  if (!opts.recordHistory) { /* caller resets history */ }
}

/* ============ library UI ============ */
const LIB_ICONS = { /* reuse canvas glyphs, scaled */ };
function libIcon(type) {
  const d = DEFS[type];
  if (!d) return '';
  let inner = d.draw(type === 'input' ? { state: 1 } : { outCount: 1 });
  return `<svg viewBox="-70 -45 140 100">${inner}</svg>`;
}
function buildLibrary() {
  const host = $('library'); host.innerHTML = '';

  // component search
  const search = document.createElement('input');
  search.id = 'libSearch'; search.className = 'field lib-search';
  search.type = 'search'; search.placeholder = 'Search components…'; search.autocomplete = 'off';
  search.addEventListener('input', () => filterLibrary(search.value));
  host.appendChild(search);

  const gateSec = section('Gates');
  const gateGrid = document.createElement('div'); gateGrid.className = 'lib-grid';
  for (const t of GATE_ORDER) gateGrid.appendChild(libItem(t, DEFS[t].label, DEFS[t].sub));
  gateSec.appendChild(gateGrid); host.appendChild(gateSec);

  const advSec = section('Advanced');
  const advGrid = document.createElement('div'); advGrid.className = 'lib-grid';
  const ADV_ORDER = ['mux2', 'mux4', 'demux2', 'decoder2x4', 'halfadder', 'fulladder', 'bcd7seg', 'alu4'];
  for (const t of ADV_ORDER) advGrid.appendChild(libItem(t, DEFS[t].label, DEFS[t].sub));
  advSec.appendChild(advGrid); host.appendChild(advSec);

  const seqSec = section('Sequential · Clocked');
  const seqGrid = document.createElement('div'); seqGrid.className = 'lib-grid';
  const SEQ_ORDER = ['srflipflop', 'dflipflop', 'tflipflop', 'jkflipflop', 'register4', 'counter4'];
  for (const t of SEQ_ORDER) seqGrid.appendChild(libItem(t, DEFS[t].label, DEFS[t].sub));
  seqSec.appendChild(seqGrid); host.appendChild(seqSec);

  const ioSec = section('Inputs & Outputs');
  const ioGrid = document.createElement('div'); ioGrid.className = 'lib-grid';
  ioGrid.appendChild(libItem('input', 'Switch', '0 / 1'));
  ioGrid.appendChild(libItem('clock', 'Clock', 'CLK'));
  ioGrid.appendChild(libItem('led', 'LED', 'Indicator'));
  ioGrid.appendChild(libItem('sevenseg', '7-Segment', 'a–g'));
  ioSec.appendChild(ioGrid); host.appendChild(ioSec);

  const wireSec = section('Wiring');
  const wireGrid = document.createElement('div'); wireGrid.className = 'lib-grid';
  wireGrid.appendChild(libItem('junction', 'Junction', 'Node'));
  const wireTool = document.createElement('button');
  wireTool.className = 'lib-item tool'; wireTool.dataset.tool = 'wire';
  wireTool.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.4" fill="currentColor"/><circle cx="19" cy="12" r="2.4" fill="currentColor"/><path d="M7 12h10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Wire</span>`;
  wireTool.addEventListener('click', () => setTool('wire'));
  wireGrid.appendChild(wireTool);
  wireSec.appendChild(wireGrid); host.appendChild(wireSec);

  // active state sync
  host.querySelectorAll('.lib-item[data-type]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.type)));
}
function filterLibrary(q) {
  q = (q || '').trim().toLowerCase();
  document.querySelectorAll('#library .lib-section').forEach(sec => {
    let any = false;
    sec.querySelectorAll('.lib-item').forEach(it => {
      const hay = [it.textContent, it.title, it.dataset.type || '', it.dataset.tool || ''].join(' ').toLowerCase();
      const show = !q || hay.includes(q);
      it.style.display = show ? '' : 'none';
      if (show) any = true;
    });
    sec.style.display = any ? '' : 'none';
  });
}
function section(title) { const s = document.createElement('div'); s.className = 'lib-section'; s.innerHTML = `<div class="lib-title">${title}</div>`; return s; }
function libItem(type, label, sub) {
  const b = document.createElement('button');
  b.className = 'lib-item'; b.dataset.type = type;
  b.innerHTML = `${libIcon(type)}<span>${label}${sub ? '' : ''}</span>`;
  b.title = label + (sub ? ' — ' + sub : '');
  return b;
}

/* ============ tool state ============ */
const HINTS = {
  select: 'Click to select · drag to move · click a switch to toggle',
  wire: 'Click an output pin, then an input pin to connect',
  delete: 'Click a component or wire to erase it',
};
function setTool(t) {
  S.tool = t; cancelPending();
  svg.setAttribute('data-tool', t);
  svg.classList.toggle('placeMode', !!DEFS[t]);
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
  document.querySelectorAll('.lib-item[data-type]').forEach(b => b.classList.toggle('active', b.dataset.type === t));
  document.querySelectorAll('.lib-item[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
  setStatus(DEFS[t] ? `Click the canvas to place ${DEFS[t].label}` : (HINTS[t] || 'Ready'));
  renderInspector(); renderStatus();
}
function cancelPending() {
  if (S.pending) { S.pending = null; layers.pending.innerHTML = ''; svg.querySelectorAll('.pin.hot').forEach(p => p.classList.remove('hot')); }
}

/* ============ inspector ============ */
let inspTab = 'properties';

function cellMark(v) { return v === 1 ? '1' : v === 0 ? '0' : v === 'Z' ? 'Z' : '-'; }
function cellCls(v) { return v === 'Z' ? 'z' : ''; }

function legendBlock() {
  return `<div class="insp-section"><div class="insp-title">Signal legend</div>
    <div class="legend">
      <span class="badge off">0 (LOW)</span><span class="badge on">1 (HIGH)</span>
      <span class="badge z">Z (hi-Z)</span><span class="badge off">— unconnected</span>
    </div></div>`;
}

function renderPropertiesPane(c) {
  if (!c) {
    return `<div class="insp-section"><div class="insp-title">Component</div>
      <div class="insp-empty">Nothing selected. Click a component, or pick one from the library to place.</div></div>` + legendBlock();
  }
  const v = S.led[c.id] ?? (S.out[c.id] ? S.out[c.id][0] : null);
  const vDisp = v === 'Z' ? 'Z' : v == null ? '—' : v;
  const vCls = v === 1 ? 'on' : v === 'Z' ? 'z' : 'off';
  return `<div class="insp-section">
      <div class="insp-title">Component</div>
      <div class="insp-row"><span class="k">Type</span><span class="badge">${DEFS[c.type].label}</span></div>
      <div class="insp-row"><span class="k">Output</span><span class="badge ${vCls}" id="inspOutput">${vDisp}</span></div>
      <label class="field-label">Name</label>
      <input class="field" id="inspName" value="${escapeXml(c.label || '')}" placeholder="${escapeXml(defaultLabel(c))}" maxlength="40"/>
      <div class="insp-row" style="margin-top:9px"><span class="k">Position</span><span class="v">${c.x}, ${c.y}</span></div>
      ${c.type === 'input' ? `<div class="insp-row"><span class="k">State</span><span class="badge ${c.state ? 'on' : 'off'}">${c.state ? '1 (HIGH)' : '0 (LOW)'}</span></div>
        <button class="btn block" id="inspToggle">Toggle switch</button>` : ''}
      <div class="btn-row">
        <button class="btn" id="inspDup">Duplicate</button>
        <button class="btn danger" id="inspDelete">Delete</button>
      </div>
    </div>` + legendBlock();
}

function renderTruthPane(c) {
  const ttType = c ? c.type : (DEFS[S.tool] ? S.tool : 'and');
  const tt = ttType && Logic.truthTable(ttType);
  if (!tt) return `<div class="insp-empty">No truth table for this component.</div>` + legendBlock();
  return `<div class="insp-section"><div class="insp-title">Truth Table — ${tt.title}${c ? '' : ' (library preview)'}</div>
      <table class="ttable"><tr>${tt.cols.map(h => `<th>${h}</th>`).join('')}</tr>
      ${tt.rows.map(r => `<tr>${r.map(v => `<td class="${v === 'Z' ? 'z' : ''}">${v}</td>`).join('')}</tr>`).join('')}</table></div>` + legendBlock();
}

function renderCircuitPane() {
  const ct = Logic.circuitTruthTable(serializeCircuit(), { maxInputs: 8 });
  if (!ct || ct.kind === 'empty-inputs') {
    return `<div class="insp-section"><div class="insp-title">Circuit Truth Table</div>
      <div class="insp-empty">No input switches. Add a <b>Switch</b> component to enumerate input combinations.</div></div>`;
  }
  if (ct.kind === 'empty-outputs') {
    return `<div class="insp-section"><div class="insp-title">Circuit Truth Table</div>
      <div class="insp-empty">No outputs. Add an <b>LED</b> output to read results for all ${Math.pow(2, ct.inputs)} input combinations.</div></div>`;
  }
  if (ct.kind === 'too-many') {
    return `<div class="insp-section"><div class="insp-title">Circuit Truth Table</div>
      <div class="insp-empty">Too many input switches (${ct.inputs}); truth tables are limited to ${ct.max} inputs
        (2<sup>${ct.max}</sup> = ${Math.pow(2, ct.max)} rows). Disconnect or reduce switches.</div></div>`;
  }
  const inCols = ct.inputs.length, outCols = ct.outputs.length;
  const head1 = `<tr><th class="in-group" colspan="${inCols}">INPUTS</th><th class="out-group" colspan="${outCols}">OUTPUTS</th></tr>`;
  const head2 = `<tr>${ct.inputs.map(h => `<th title="input switch">${escapeXml(h)}</th>`).join('')}` +
                `${ct.outputs.map(h => `<th title="LED output">${escapeXml(h)}</th>`).join('')}</tr>`;
  const body = ct.rows.map(r =>
    `<tr class="${r.current ? 'cur' : ''}">${r.inputs.map(v => `<td class="${cellCls(v)}">${cellMark(v)}</td>`).join('')}` +
    `${r.outputs.map(v => `<td class="${cellCls(v)}">${cellMark(v)}</td>`).join('')}</tr>`).join('');
  return `<div class="insp-section"><div class="insp-title">Circuit Truth Table</div>
      <div class="insp-row"><span class="k">${inCols} input${inCols === 1 ? '' : 's'}</span><span class="v">${outCols} output${outCols === 1 ? '' : 's'} · ${ct.rows.length} rows</span></div>
      <div class="ttable-scroll"><table class="ttable">${head1}${head2}${body}</table></div></div>`;
}

/* lightweight per-frame refresh of dynamic inspector fields (never rebuilds text fields) */
function updateInspectorLive() {
  if (inspTab !== 'properties') return;
  const c = compById(S.sel); if (!c) return;
  const out = $('inspOutput');
  if (out) {
    const v = S.led[c.id] ?? (S.out[c.id] ? S.out[c.id][0] : null);
    out.className = 'badge ' + (v === 1 ? 'on' : v === 'Z' ? 'z' : 'off');
    out.textContent = v === 'Z' ? 'Z' : v == null ? '—' : String(v);
  }
}

function renderInspector() {
  const host = $('inspector'); if (!host) return;
  const c = compById(S.sel);
  let body = '';
  if (inspTab === 'truth') body = renderTruthPane(c);
  else if (inspTab === 'circuit') body = renderCircuitPane();
  else body = renderPropertiesPane(c);

  const tabs = [['properties', 'Component'], ['truth', 'Truth Table'], ['circuit', 'Circuit Table']];
  host.innerHTML =
    `<div class="insp-tabs" role="tablist">${tabs.map(([k, label]) =>
      `<button class="insp-tab${inspTab === k ? ' active' : ''}" data-tab="${k}" role="tab">${label}</button>`).join('')}</div>
     <div class="insp-body">${body}</div>`;

  host.querySelectorAll('.insp-tab').forEach(b => b.addEventListener('click', () => { inspTab = b.dataset.tab; renderInspector(); }));

  if (inspTab === 'properties' && c) {
    const name = $('inspName');
    if (name) {
      name.addEventListener('focus', record);
      name.addEventListener('input', () => { c.label = name.value.trim() || undefined; updateCompLabel(c); });
      name.addEventListener('change', () => saveDraft());
    }
    if ($('inspToggle')) $('inspToggle').addEventListener('click', () => toggleSwitch(c));
    if ($('inspDup')) $('inspDup').addEventListener('click', () => duplicateSelected());
    if ($('inspDelete')) $('inspDelete').addEventListener('click', () => { deleteComp(c.id); saveDraft(); });
  }
}
function updateCompLabel(c) {
  const t = c.el.querySelector('.comp-label'); if (t) t.textContent = c.label || defaultLabel(c);
}

/* ============ status bar ============ */
function setStatus(msg) { $('statusHint').textContent = msg; }
const TOOL_NAMES = { select: 'Select', wire: 'Wire', delete: 'Erase' };
function renderStatus() {
  $('statComps').textContent = S.comps.length + (S.comps.length === 1 ? ' component' : ' components');
  $('statWires').textContent = S.wires.length + (S.wires.length === 1 ? ' wire' : ' wires');
  $('statSim').textContent = S.animOn ? 'Simulation running' : 'Simulation paused';
  const st = $('statTool'); if (st) st.textContent = DEFS[S.tool] ? 'Place ' + DEFS[S.tool].label : (TOOL_NAMES[S.tool] || 'Select');
}
function updateEmpty() { $('emptyState').classList.toggle('show', S.comps.length === 0); }

/* ============ switch ============ */
function toggleSwitch(c) { record(); c.state = c.state ? 0 : 1; rebuildComp(c); S.dirty = true; renderInspector(); saveDraft(); }

/* ============ duplicate / mirror ============ */
function duplicateSelected() {
  const c = compById(S.sel); if (!c) return; record();
  const dup = addComp(c.type, c.x + GRID, c.y + GRID, { state: c.state ? 1 : 0, outCount: c.outCount, label: c.label, mx: mX(c), my: mY(c) });
  S.sel = dup.id; updateSel(); renderInspector(); saveDraft();
}
function mirrorSelected(axis) {
  const c = compById(S.sel); if (!c) return;
  record();
  if (axis === 'y') c.my = mY(c) === 1 ? -1 : 1;
  else c.mx = mX(c) === 1 ? -1 : 1;
  rebuildComp(c); S.dirty = true; saveDraft(); renderInspector(); renderStatus();
}

/* ============ context menu ============ */
const ctxMenu = $('ctxMenu');
function closeCtx() { if (!ctxMenu) return; ctxMenu.hidden = true; ctxMenu.innerHTML = ''; }
function openCtx(x, y, items) {
  ctxMenu.innerHTML = '';
  for (const it of items) {
    if (it.sep) { const d = document.createElement('div'); d.className = 'ctx-sep'; ctxMenu.appendChild(d); continue; }
    const b = document.createElement('button');
    b.className = 'ctx-item'; b.type = 'button'; b.setAttribute('role', 'menuitem');
    if (it.disabled) { b.disabled = true; b.classList.add('disabled'); }
    b.innerHTML = `<span class="ctx-label">${escapeXml(it.label)}</span>${it.shortcut ? `<span class="ctx-key">${escapeXml(it.shortcut)}</span>` : ''}`;
    if (!it.disabled) b.addEventListener('click', () => { closeCtx(); it.action(); });
    ctxMenu.appendChild(b);
  }
  ctxMenu.hidden = false;
  const r = ctxMenu.getBoundingClientRect();
  ctxMenu.style.left = Math.max(4, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
  ctxMenu.style.top = Math.max(4, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
}
function resetZoom() {
  const r = svg.getBoundingClientRect();
  zoomAt(1 / S.view.k, r.left + r.width / 2, r.top + r.height / 2);
}
function openCanvasCtx(e, compEl, wireHit) {
  if (compEl) {
    const c = compById(+compEl.dataset.id); if (!c) return;
    S.sel = c.id; updateSel(); renderInspector();
    const items = [
      { label: 'Duplicate', shortcut: 'Ctrl+D', action: duplicateSelected },
      { label: 'Mirror X', shortcut: 'M', action: () => mirrorSelected('x') },
      { label: 'Mirror Y', shortcut: 'Shift+M', action: () => mirrorSelected('y') },
    ];
    if (c.type === 'input') items.push({ label: 'Toggle switch', shortcut: 'Space', action: () => toggleSwitch(c) });
    items.push({ sep: true });
    items.push({ label: 'Rename…', action: () => { inspTab = 'properties'; renderInspector(); const n = $('inspName'); if (n) { n.focus(); n.select(); } } });
    items.push({ sep: true });
    items.push({ label: 'Delete', shortcut: 'Del', action: () => { deleteComp(c.id); saveDraft(); } });
    openCtx(e.clientX, e.clientY, items);
  } else if (wireHit) {
    const w = S.wires.find(w => w.id === +wireHit.dataset.w);
    openCtx(e.clientX, e.clientY, w ? [{ label: 'Delete wire', shortcut: 'Del', action: () => { deleteWire(w.id); saveDraft(); } }] : []);
  } else {
    openCtx(e.clientX, e.clientY, [
      { label: 'Fit to content', shortcut: 'F', action: centerView },
      { label: 'Reset zoom', shortcut: '', action: resetZoom },
      { label: settings.snap ? 'Turn off grid snap' : 'Turn on grid snap', shortcut: 'G', action: toggleGrid },
      { sep: true },
      { label: 'Clear selection', action: () => { S.sel = null; updateSel(); renderInspector(); } },
    ]);
  }
}

/* ============ events ============ */
svg.addEventListener('contextmenu', e => {
  e.preventDefault();
  cancelPending();
  openCanvasCtx(e, e.target.closest ? e.target.closest('.comp') : null, e.target.closest ? e.target.closest('.whit') : null);
});
window.addEventListener('pointerdown', e => { if (ctxMenu && !ctxMenu.hidden && !(e.target.closest && e.target.closest('#ctxMenu'))) closeCtx(); }, true);
window.addEventListener('blur', closeCtx);
window.addEventListener('resize', closeCtx);

svg.addEventListener('pointerdown', e => {
  svg.focus();
  if (e.button === 2) return;
  const wpt = toWorld(e);
  const pin = e.target.closest ? e.target.closest('.pin') : null;
  const compEl = e.target.closest ? e.target.closest('.comp') : null;
  const wireHit = e.target.closest ? e.target.closest('.whit') : null;

  if (S.tool === 'wire') { if (pin && pin.classList.contains('halo')) startPending(pin, wpt); return; }

  if (S.tool === 'delete') {
    if (compEl) deleteComp(+compEl.dataset.id);
    else if (wireHit) deleteWire(+wireHit.dataset.w);
    return;
  }

  if (S.tool === 'select') {
    if (compEl) {
      const c = compById(+compEl.dataset.id);
      S.sel = c.id; updateSel(); renderInspector();
      S.drag = { id: c.id, dx: c.x - wpt.x, dy: c.y - wpt.y, sx: e.clientX, sy: e.clientY, moved: false, c, recorded: false };
    } else if (wireHit) {
      // select wire for deletion hint
      S.sel = null; updateSel(); renderInspector();
    } else {
      S.sel = null; updateSel(); renderInspector();
      S.pan = { sx: e.clientX, sy: e.clientY, ox: S.view.ox, oy: S.view.oy };
    }
    return;
  }

  if (DEFS[S.tool]) { record(); addComp(S.tool, wpt.x, wpt.y); saveDraft(); renderInspector(); renderStatus(); }
});

function startPending(pin, wpt) {
  S.pending = { cid: +pin.dataset.c, i: +pin.dataset.i, dir: pin.dataset.d };
  svg.querySelectorAll('.pin.halo').forEach(p => { if (p.dataset.d !== S.pending.dir && +p.dataset.c !== S.pending.cid) p.classList.add('hot'); });
  const a = compById(S.pending.cid);
  const p = DEFS[a.type][S.pending.dir === 'out' ? 'outputs' : 'inputs'](a)[S.pending.i];
  const pw = pinWorld(a, p); S.pending.x = pw.x; S.pending.y = pw.y;
  S.pending.el = el('path', { class: 'pending' }, layers.pending);
  movePending(wpt);
}
function movePending(wpt) { if (S.pending) S.pending.el.setAttribute('d', wireRoute(S.pending.x, S.pending.y, wpt.x, wpt.y)); }
function endPending(e) {
  if (!S.pending) return;
  const node = document.elementFromPoint(e.clientX, e.clientY);
  const pin = node && node.closest ? node.closest('.pin') : null;
  if (pin && pin.classList.contains('halo')) {
    const cid = +pin.dataset.c, i = +pin.dataset.i, dir = pin.dataset.d;
    if (dir !== S.pending.dir && cid !== S.pending.cid) {
      let fc, fp, tc, tp;
      if (S.pending.dir === 'out') { fc = S.pending.cid; fp = S.pending.i; tc = cid; tp = i; }
      else { fc = cid; fp = i; tc = S.pending.cid; tp = S.pending.i; }
      addWire(fc, fp, tc, tp); saveDraft();
    }
  }
  cancelPending();
}

window.addEventListener('pointermove', e => {
  const wpt = toWorld(e);
  const sc = $('statCoords'); if (sc) sc.textContent = Math.round(wpt.x) + ', ' + Math.round(wpt.y);
  if (S.pending) { movePending(wpt); return; }
  if (S.drag) {
    const c = S.drag.c;
    const nx = snap(wpt.x + S.drag.dx), ny = snap(wpt.y + S.drag.dy);
    if (Math.abs(e.clientX - S.drag.sx) + Math.abs(e.clientY - S.drag.sy) > 3) S.drag.moved = true;
    if (nx !== c.x || ny !== c.y) {
      if (!S.drag.recorded) { record(); S.drag.recorded = true; }
      c.x = nx; c.y = ny; c.el.setAttribute('transform', compTransform(c));
      refreshWiresOf(c.id); updateSel(); S.dirty = true;
    }
    return;
  }
  if (S.pan) {
    S.view.ox = S.pan.ox - (e.clientX - S.pan.sx) / S.view.k;
    S.view.oy = S.pan.oy - (e.clientY - S.pan.sy) / S.view.k;
    applyView();
  }
});

window.addEventListener('pointerup', e => {
  if (S.pending) { endPending(e); return; }
  if (S.drag) {
    if (!S.drag.moved && S.drag.c.type === 'input') toggleSwitch(S.drag.c);
    else if (S.drag.moved) { S.dirty = true; renderInspector(); renderStatus(); saveDraft(); }
    S.drag = null; return;
  }
  S.pan = null;
});

svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });

window.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

  if (typing) return; // don't hijack text fields

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (e.shiftKey) openSave('saveAs'); else doSave(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); openLoad(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelected(); saveDraft(); return; }

  if ((e.ctrlKey || e.metaKey) && e.key === 'F1') { e.preventDefault(); settings.ribbon = !settings.ribbon; saveSettings(); applySettings(); return; }
  if (e.key === 'Escape') { closeCtx(); cancelPending(); setTool('select'); closeModals(); }
  if (e.key === 'm') { mirrorSelected('x'); }
  if (e.key === 'M') { mirrorSelected('y'); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel != null) { deleteComp(S.sel); saveDraft(); }
  if (e.key === 'v' || e.key === 'V') setTool('select');
  if (e.key === 'w' || e.key === 'W') setTool('wire');
  if (e.key === 'x' || e.key === 'X') setTool('delete');
  if (e.key === 'f' || e.key === 'F') centerView();
  if (e.key === 'g' || e.key === 'G') toggleGrid();
  if (e.key === ' ') e.preventDefault();
  if ((e.key === ' ' || e.key === 'Enter')) {
    const c = compById(S.sel); if (c && c.type === 'input') { e.preventDefault(); toggleSwitch(c); }
  }
  // nudge
  if (S.sel != null && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    const c = compById(S.sel); if (!c) return; e.preventDefault();
    record(); const step = e.shiftKey ? GRID : 1;
    if (e.key === 'ArrowLeft') c.x -= step; if (e.key === 'ArrowRight') c.x += step;
    if (e.key === 'ArrowUp') c.y -= step; if (e.key === 'ArrowDown') c.y += step;
    c.el.setAttribute('transform', compTransform(c)); refreshWiresOf(c.id); updateSel(); S.dirty = true; saveDraft();
  }
});
/* ============ toolbar wiring ============ */
document.querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('zoomIn').addEventListener('click', () => { const r = wrap.getBoundingClientRect(); zoomAt(1.25, r.left + r.width / 2, r.top + r.height / 2); });
$('zoomOut').addEventListener('click', () => { const r = wrap.getBoundingClientRect(); zoomAt(.8, r.left + r.width / 2, r.top + r.height / 2); });
$('zoomPct').addEventListener('click', centerView);
$('fitBtn').addEventListener('click', centerView);
$('undoBtn').addEventListener('click', undo);
$('redoBtn').addEventListener('click', redo);
$('gridBtn').addEventListener('click', toggleGrid);
function toggleGrid() { settings.snap = !settings.snap; saveSettings(); applySettings(); }

/* ============ IDE settings (persisted) ============ */
const SETTINGS_KEY = 'notfolk.settings';
const DEFAULT_SETTINGS = { snap: true, grid: true, labels: true, values: false, anim: true, minimap: false, status: true, ribbon: true };
let settings = Object.assign({}, DEFAULT_SETTINGS);
function loadSettings() {
  try { settings = Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); }
  catch (e) { settings = Object.assign({}, DEFAULT_SETTINGS); }
}
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} }
function applySettings() {
  S.snap = settings.snap;
  S.animOn = settings.anim;
  const grid = $('bgGrid'); if (grid) grid.style.display = settings.grid ? '' : 'none';
  svg.classList.toggle('hide-labels', !settings.labels);
  const mm = $('minimap'); if (mm) mm.hidden = !settings.minimap;
  const sb = document.querySelector('.statusbar'); if (sb) sb.style.display = settings.status ? '' : 'none';
  $('app').classList.toggle('ribbon-collapsed', !settings.ribbon);
  const pressed = { gridBtn: settings.snap, optGrid: settings.grid, optLabels: settings.labels, optValues: settings.values, optAnim: settings.anim, optMinimap: settings.minimap, statusToggle: settings.status };
  for (const id in pressed) { const b = $(id); if (b) b.setAttribute('aria-pressed', String(pressed[id])); }
  const rc = $('ribbonCollapse'); if (rc) rc.setAttribute('aria-pressed', String(!settings.ribbon));
  const run = $('runBtn');
  if (run) { run.innerHTML = settings.anim ? '&#9654; Run' : '&#10074;&#10074; Paused'; run.classList.toggle('primary', settings.anim); }
  if (settings.values) ensureValueLabels(); else clearValueLayer();
  if (mm && settings.minimap) renderMinimap();
  renderStatus();
}
function bindOption(id, key) {
  const b = $(id); if (!b) return;
  b.addEventListener('click', () => { settings[key] = !settings[key]; saveSettings(); applySettings(); });
}
bindOption('optGrid', 'grid'); bindOption('optLabels', 'labels'); bindOption('optValues', 'values');
bindOption('optAnim', 'anim'); bindOption('optMinimap', 'minimap'); bindOption('statusToggle', 'status');

/* ---------- ribbon tabs ---------- */
function showRibbon(name) {
  document.querySelectorAll('.ribbon-tab').forEach(b => {
    const on = b.dataset.ribbon === name;
    b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.ribbon-panel').forEach(p => { p.hidden = p.dataset.panel !== name; });
}
document.querySelectorAll('.ribbon-tab').forEach(b => {
  b.addEventListener('click', () => showRibbon(b.dataset.ribbon));
  b.addEventListener('dblclick', () => { settings.ribbon = !settings.ribbon; saveSettings(); applySettings(); });
});
if ($('ribbonCollapse')) $('ribbonCollapse').addEventListener('click', () => { settings.ribbon = !settings.ribbon; saveSettings(); applySettings(); });

/* ---------- selection buttons ---------- */
if ($('dupBtn')) $('dupBtn').addEventListener('click', duplicateSelected);
if ($('delBtn')) $('delBtn').addEventListener('click', () => { if (S.sel != null) { deleteComp(S.sel); saveDraft(); } });

/* ---------- live wire-value labels ---------- */
const valueEls = new Map();
function clearValueLayer() { if (layers.values) layers.values.innerHTML = ''; valueEls.clear(); }
function ensureValueLabels() {
  if (!layers.values) return;
  for (const w of S.wires) {
    if (!valueEls.has(w.id)) valueEls.set(w.id, el('text', { class: 'wvalue', 'data-w': w.id }, layers.values));
  }
  for (const [id, node] of valueEls) if (!S.wires.find(w => w.id === id)) { node.remove(); valueEls.delete(id); }
}
function updateValueLabels() {
  if (!settings.values) return;
  ensureValueLabels();
  for (const w of S.wires) {
    const node = valueEls.get(w.id); if (!node) continue;
    if (w.len > 0) {
      try { const pt = w.el.getPointAtLength(w.len / 2); node.setAttribute('x', pt.x); node.setAttribute('y', pt.y - 5); } catch (e) {}
    }
    const v = w.value;
    node.textContent = v === 1 ? '1' : v === 0 ? '0' : v === 'Z' ? 'Z' : '';
    node.setAttribute('class', 'wvalue ' + (v === 1 ? 'on' : v === 'Z' ? 'z' : v === 0 ? 'off' : 'none'));
  }
}

/* ---------- minimap ---------- */
let lastMinimap = 0;
function compBounds(c) {
  const h = DEFS[c.type].hit, mx = mX(c), my = mY(c);
  const x = c.x + (mx === 1 ? h[0] : -(h[0] + h[2])), y = c.y + (my === 1 ? h[1] : -(h[1] + h[3]));
  return { x, y, w: h[2], h: h[3] };
}
function renderMinimap() {
  const mm = $('minimap'); if (!mm || !settings.minimap) return;
  const r = wrap.getBoundingClientRect();
  const vw = r.width / S.view.k, vh = r.height / S.view.k, vx = S.view.ox, vy = S.view.oy;
  let x0 = vx, y0 = vy, x1 = vx + vw, y1 = vy + vh;
  for (const c of S.comps) { const b = compBounds(c); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  const pad = 60; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const W = mm.clientWidth || 160, H = mm.clientHeight || 110;
  const k = Math.min(W / (x1 - x0), H / (y1 - y0));
  const ox = (W - (x1 - x0) * k) / 2 - x0 * k, oy = (H - (y1 - y0) * k) / 2 - y0 * k;
  mm.dataset.k = k; mm.dataset.ox = ox; mm.dataset.oy = oy;
  let s = '';
  for (const c of S.comps) {
    const b = compBounds(c);
    s += `<rect x="${(b.x * k + ox).toFixed(1)}" y="${(b.y * k + oy).toFixed(1)}" width="${Math.max(2.5, b.w * k).toFixed(1)}" height="${Math.max(2, b.h * k).toFixed(1)}" rx="1"/>`;
  }
  s += `<rect class="mm-view" x="${(vx * k + ox).toFixed(1)}" y="${(vy * k + oy).toFixed(1)}" width="${(vw * k).toFixed(1)}" height="${(vh * k).toFixed(1)}"/>`;
  mm.innerHTML = s;
}
function centerOn(wx, wy) {
  const r = wrap.getBoundingClientRect();
  S.view.ox = wx - (r.width / 2) / S.view.k;
  S.view.oy = wy - (r.height / 2) / S.view.k;
  applyView(); renderMinimap();
}
if ($('minimap')) {
  const mmToWorld = e => {
    const mm = $('minimap'), rect = mm.getBoundingClientRect();
    const k = +mm.dataset.k || 1, ox = +mm.dataset.ox || 0, oy = +mm.dataset.oy || 0;
    return { x: ((e.clientX - rect.left) - ox) / k, y: ((e.clientY - rect.top) - oy) / k };
  };
  $('minimap').addEventListener('pointerdown', e => {
    e.preventDefault(); const p = mmToWorld(e); centerOn(p.x, p.y);
    const move = ev => { const q = mmToWorld(ev); centerOn(q.x, q.y); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  });
}

/* panel toggles */
function togglePanel(cls, btnId, ariaLabel) {
  const app = $('app'); const off = app.classList.toggle(cls);
  const b = $(btnId); if (b) b.setAttribute('aria-pressed', String(!off));
}
if ($('libToggle')) $('libToggle').addEventListener('click', () => togglePanel('no-lib', 'libToggle'));
if ($('inspPanelToggle')) $('inspPanelToggle').addEventListener('click', () => togglePanel('no-insp', 'inspPanelToggle'));

$('runBtn').addEventListener('click', () => {
  settings.anim = !settings.anim;
  saveSettings(); applySettings();
});

/* ---------- portable JSON export / import ---------- */
const CIRCUIT_FORMAT = 'not-folk-circuit';
const CIRCUIT_VERSION = 1;

function numOr(v, f) { const n = +v; return Number.isFinite(n) ? n : (f || 0); }
function clampNum(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

function makeCircuitExport() {
  return Object.assign(
    { format: CIRCUIT_FORMAT, version: CIRCUIT_VERSION, app: 'NOT FOLK', exportedAt: new Date().toISOString() },
    serializeCircuit()
  );
}

function downloadCircuitJson() {
  const payload = JSON.stringify(makeCircuitExport(), null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.href = url; a.download = 'not-folk-circuit-' + stamp + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Exported portable circuit JSON', 'ok');
}

function sanitizeImportedCircuit(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a circuit JSON object');
  if (raw.circuit && !raw.components && raw.circuit.components) raw = raw.circuit;
  if (raw.format != null && raw.format !== CIRCUIT_FORMAT) throw new Error('unsupported format: ' + raw.format);
  if (raw.version != null && numOr(raw.version, 1) > CIRCUIT_VERSION) throw new Error('unsupported version: ' + raw.version);

  const inComps = Array.isArray(raw.components) ? raw.components : [];
  const inWires = Array.isArray(raw.wires) ? raw.wires : [];
  const components = [];

  for (const rc of inComps) {
    if (!rc || typeof rc !== 'object') continue;
    if (!DEFS[rc.type]) continue;
    if (!Number.isFinite(+rc.id)) continue;
    const c = {
      id: +rc.id,
      type: rc.type,
      x: numOr(rc.x, 0),
      y: numOr(rc.y, 0),
      state: rc.state ? 1 : 0,
      outCount: clampNum(Math.round(numOr(rc.outCount, 1)) || 1, 1, Logic.JUNCTION_SLOTS || 3),
      mx: rc.mx === -1 ? -1 : 1,
      my: rc.my === -1 ? -1 : 1,
      label: typeof rc.label === 'string' ? rc.label.slice(0, 40) : undefined,
      lastClk: rc.lastClk ? 1 : 0,
    };
    if (rc.q != null) c.q = Array.isArray(rc.q) ? rc.q.slice(0, 4).map(v => (v ? 1 : 0)) : (rc.q ? 1 : 0);
    components.push(c);
  }

  const ids = new Set(components.map(c => c.id));
  const byId = new Map(components.map(c => [c.id, c]));
  const wires = [];

  for (const rw of inWires) {
    if (!rw || typeof rw !== 'object') continue;
    const fc = +rw.fc, tc = +rw.tc, fp = +(rw.fp || 0), tp = +(rw.tp || 0);
    if (!Number.isFinite(fc) || !Number.isFinite(tc) || !ids.has(fc) || !ids.has(tc)) continue;
    if (!Number.isInteger(fp) || !Number.isInteger(tp)) continue;
    const from = byId.get(fc), to = byId.get(tc);
    const outMax = DEFS[from.type].outputs(from).length;
    const inMax = DEFS[to.type].inputs(to).length;
    if (fp < 0 || tp < 0 || fp >= outMax || tp >= inMax) continue;
    if (wires.some(w => w.tc === tc && w.tp === tp)) continue;   // one driver per input
    wires.push({ fc, fp, tc, tp });
  }

  return { components, wires };
}

async function importCircuitFile(file) {
  if (!file) return;
  let raw;
  try {
    raw = JSON.parse(await file.text());
    const circuit = sanitizeImportedCircuit(raw);
    record(); loadCircuit(circuit); resetHistory(); centerView(); saveDraft(); renderInspector(); renderStatus();
    setStatus('Imported portable circuit JSON');
    currentName = null; updateDocName();
    toast('Imported ' + circuit.components.length + ' components / ' + circuit.wires.length + ' wires', 'ok');
  } catch (e) {
    toast('Import failed: ' + ((e && e.message) || e), 'err');
  }
}

if ($('exportBtn')) $('exportBtn').addEventListener('click', downloadCircuitJson);
if ($('importBtn')) $('importBtn').addEventListener('click', () => { const inp = $('importFile'); if (inp) inp.click(); });
if ($('importFile')) $('importFile').addEventListener('change', async e => { const file = e.target.files && e.target.files[0]; await importCircuitFile(file); e.target.value = ''; });

$('clearBtn').addEventListener('click', () => { if (confirm('Clear the whole circuit?')) { record(); loadCircuit({ components: [], wires: [] }); saveDraft(); currentName = null; updateDocName(); setStatus('Canvas cleared'); } });
$('demoBtn').addEventListener('click', loadDemo);
$('emptyDemo').addEventListener('click', loadDemo);

/* ---------- modals ---------- */
function openModal(id) { $(id).hidden = false; }
function closeModals() { document.querySelectorAll('.modal').forEach(m => { m.hidden = true; }); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m) closeModals(); }));
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModals));
$('helpBtn').addEventListener('click', () => openModal('helpModal'));

/* ---------- current document name + save / save as ---------- */
let currentName = null;     // name of the circuit on the server, or null
let saveMode = 'save';

function updateDocName() { const n = $('docName'); if (n) { n.textContent = currentName || 'untitled'; n.title = currentName ? 'Current circuit: ' + currentName : 'Unsaved circuit'; } }

async function saveToServer(name) {
  await api('/api/circuits/' + encodeURIComponent(name), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(serializeCircuit()),
  });
  currentName = name; updateDocName();
  toast('Saved “' + name + '”' + (window.__localMode ? ' (this browser)' : ''), 'ok');
}

async function doSave() {
  if (!currentName) { openSave('save'); return; }
  try { await saveToServer(currentName); }
  catch (e) { toast('Save failed — is the backend running?', 'err'); }
}

function openSave(mode) {
  saveMode = mode === 'saveAs' ? 'saveAs' : 'save';
  const heading = document.querySelector('#saveModal h3');
  if (heading) heading.textContent = saveMode === 'saveAs' ? 'Save As' : (currentName ? 'Save “' + currentName + '”' : 'Save circuit');
  $('saveConfirm').textContent = saveMode === 'saveAs' ? 'Save As' : 'Save';
  $('saveName').value = currentName || '';
  openModal('saveModal');
  setTimeout(() => { $('saveName').focus(); $('saveName').select(); }, 30);
}

$('saveBtn').addEventListener('click', doSave);
if ($('saveAsBtn')) $('saveAsBtn').addEventListener('click', () => openSave('saveAs'));
$('saveConfirm').addEventListener('click', async () => {
  const name = $('saveName').value.trim(); if (!name) { toast('Enter a name', 'err'); return; }
  try { await saveToServer(name); closeModals(); }
  catch (e) { toast('Save failed — is the backend running?', 'err'); }
});
$('saveName').addEventListener('keydown', e => { if (e.key === 'Enter') $('saveConfirm').click(); });

async function openLoad() {
  openModal('loadModal');
  const list = $('circuitList'); list.innerHTML = `<div class="circuit-empty">Loading…</div>`;
  try {
    const { circuits } = await api('/api/circuits');
    if (!circuits.length) { list.innerHTML = `<div class="circuit-empty">No saved circuits yet.</div>`; return; }
    list.innerHTML = '';
    for (const name of circuits) {
      const item = document.createElement('div'); item.className = 'circuit-item';
      item.innerHTML = `<span class="name">${escapeXml(name)}</span><button class="btn danger icon" data-del>✕</button>`;
      item.querySelector('.name').addEventListener('click', async () => {
        try { const circuit = await api('/api/circuits/' + encodeURIComponent(name)); record(); loadCircuit(circuit); resetHistory(); centerView(); saveDraft(); currentName = name; updateDocName(); closeModals(); toast('Opened “' + name + '”', 'ok'); }
        catch (e) { toast('Open failed', 'err'); }
      });
      item.querySelector('[data-del]').addEventListener('click', async e => {
        e.stopPropagation();
        try { await api('/api/circuits/' + encodeURIComponent(name), { method: 'DELETE' }); item.remove(); if (currentName === name) { currentName = null; updateDocName(); } toast('Deleted', 'ok'); }
        catch (err) { toast('Delete failed', 'err'); }
      });
      list.appendChild(item);
    }
  } catch (e) { list.innerHTML = `<div class="circuit-empty">Couldn’t reach the backend.<br/>Restart NOT FOLK.</div>`; }
}
$('loadBtn').addEventListener('click', openLoad);

/* No backend (hosted web build / GitHub Pages): circuits save to localStorage. */
const LOCAL_STORE_KEY = 'notfolk.circuits';
function localStore() { try { return JSON.parse(localStorage.getItem(LOCAL_STORE_KEY)) || {}; } catch (e) { return {}; } }
function localSaveStore(o) { localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(o)); }
function localApi(path, opts) {
  opts = opts || {};
  const m = path.match(/^\/api\/circuits(?:\/([^/]+))?$/);
  if (!m) return null;
  const name = m[1] ? decodeURIComponent(m[1]) : null;
  const method = (opts.method || 'GET').toUpperCase();
  const store = localStore();
  if (!name && method === 'GET') return { circuits: Object.keys(store).sort() };
  if (name && method === 'GET') { if (!(name in store)) throw new Error('not found'); return store[name]; }
  if (name && method === 'POST') {
    const raw = JSON.parse(opts.body || '{}');
    const circuit = raw.circuit || raw;
    store[name] = { name, savedAt: new Date().toISOString(), components: circuit.components || [], wires: circuit.wires || [] };
    localSaveStore(store); return { ok: true, name };
  }
  if (name && method === 'DELETE') { delete store[name]; localSaveStore(store); return { ok: true }; }
  return null;
}
async function api(path, opts) {
  try {
    const r = await fetch(API_BASE + path, opts);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    window.__localMode = false;
    return r.json();
  } catch (e) {
    const local = localApi(path, opts);
    if (local !== null) { window.__localMode = true; return local; }
    throw e;
  }
}

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg, kind) {
  const t = $('toast'); t.textContent = msg; t.className = 'toast ' + (kind || ''); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

/* ---------- local draft ---------- */
function saveDraft() { try { localStorage.setItem('lgsim.draft', JSON.stringify(serializeCircuit())); } catch (e) {} }
function loadDraft() { try { const d = JSON.parse(localStorage.getItem('lgsim.draft')); if (d && (d.components || []).length) { loadCircuit(d); return true; } } catch (e) {} return false; }

/* ============ demo circuit ============ */
function loadDemo() {
  record();
  currentName = null; updateDocName();
  const demo = {
    components: [
      { id: 1, type: 'input', x: 120, y: 120, state: 1, label: 'A' },
      { id: 2, type: 'input', x: 120, y: 264, state: 0, label: 'B' },
      { id: 3, type: 'and', x: 384, y: 192, label: 'AND1' },
      { id: 4, type: 'led', x: 624, y: 192, label: 'OUT' },
      { id: 5, type: 'input', x: 120, y: 432, state: 1, label: 'S3' },
      { id: 6, type: 'not', x: 384, y: 432 },
      { id: 7, type: 'led', x: 624, y: 432, label: 'INV' },
      { id: 8, type: 'input', x: 120, y: 600, state: 1 },
      { id: 9, type: 'input', x: 120, y: 720, state: 0 },
      { id: 10, type: 'xor', x: 384, y: 660 },
      { id: 11, type: 'led', x: 624, y: 660 },
      { id: 12, type: 'input', x: 900, y: 120, state: 1, label: 'DATA' },
      { id: 13, type: 'input', x: 900, y: 264, state: 1, label: 'EN' },
      { id: 14, type: 'tristate', x: 1164, y: 192 },
      { id: 15, type: 'led', x: 1404, y: 192 },
      { id: 16, type: 'input', x: 900, y: 480, state: 1 },
      { id: 17, type: 'junction', x: 1080, y: 480, outCount: 2 },
      { id: 18, type: 'buffer', x: 1300, y: 420 },
      { id: 19, type: 'led', x: 1520, y: 420 },
      { id: 20, type: 'led', x: 1280, y: 560 },
    ],
    wires: [
      { fc: 1, fp: 0, tc: 3, tp: 0 }, { fc: 2, fp: 0, tc: 3, tp: 1 }, { fc: 3, fp: 0, tc: 4, tp: 0 },
      { fc: 5, fp: 0, tc: 6, tp: 0 }, { fc: 6, fp: 0, tc: 7, tp: 0 },
      { fc: 8, fp: 0, tc: 10, tp: 0 }, { fc: 9, fp: 0, tc: 10, tp: 1 }, { fc: 10, fp: 0, tc: 11, tp: 0 },
      { fc: 12, fp: 0, tc: 14, tp: 0 }, { fc: 13, fp: 0, tc: 14, tp: 1 }, { fc: 14, fp: 0, tc: 15, tp: 0 },
      { fc: 16, fp: 0, tc: 17, tp: 0 }, { fc: 17, fp: 0, tc: 18, tp: 0 }, { fc: 18, fp: 0, tc: 19, tp: 0 }, { fc: 17, fp: 1, tc: 20, tp: 0 },
    ],
  };
  loadCircuit(demo); resetHistory(); centerView(); saveDraft(); setStatus('Demo circuit loaded'); setTool('select');
}

/* ============ themes ============ */
function buildThemePicker() {
  const sel = $('themeSelect'); if (!sel || !window.LGThemes) return;
  sel.innerHTML = '';
  for (const [mode, label] of [['dark', 'Dark'], ['light', 'Light']]) {
    const og = document.createElement('optgroup'); og.label = label;
    for (const t of LGThemes.list(mode)) {
      const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; og.appendChild(o);
    }
    sel.appendChild(og);
  }
  sel.value = LGThemes.current() || 'logic-dark';
  sel.addEventListener('change', () => LGThemes.apply(sel.value));
}

/* ============ init ============ */
if (window.LGThemes) {
  LGThemes.apply(LGThemes.saved() || 'midnight-navy', false);
  buildThemePicker();
}
loadSettings();
buildLibrary();
selBox = el('rect', { class: 'selbox', x: 0, y: 0, width: 0, height: 0, style: 'display:none' }, layers.sel);
selBox.style.display = 'none';
if (!loadDraft()) { /* start empty */ }
updateDocName();
renderInspector(); renderStatus(); updateEmpty();
showRibbon('home');
applySettings();
setTool('select');
new ResizeObserver(() => applyView()).observe(wrap);
applyView(); centerView(); resetHistory();
requestAnimationFrame(tick);

// backend health (non-fatal)
fetch(API_BASE + '/api/health').then(r => r.ok ? null : null).catch(() => {});
})();
