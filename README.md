# NOT FOLK

![NOT FOLK demo](docs/demo.gif)

**NOT FOLK** = NOT-gate + folk (pun). Arabic for “not above or jump up” per the brief:
**Jump up** → نط فوق · **not gate above** → بوابة "لا" في الأعلى (NOT gate).

A light digital-logic simulator for Windows, plus a web version.

## Get it

- **Windows x64** — `NotFolk-amd64-installer.exe` or `NotFolk-portable-win-x64.zip` from
  [Releases](https://github.com/Nexo186/not-folk/releases)
- **Web** — **https://nexo186.github.io/not-folk/** (no install; circuits save in your browser)

## What it does

- **Gates** — AND, OR, NOT, NAND, NOR, XOR, XNOR, Buffer, Tri-State, Comparator (A > B)
- **Advanced** — MUX 2:1 / 4:1, DEMUX 1:2, Decoder 2→4, Half / Full Adder, BCD→7-Seg, ALU 4-bit
- **Sequential** (rising-edge) — SR / D / T / JK flip-flops, 4-bit register, 4-bit counter, Clock
- **I/O** — Switch, LED, 7-Segment display, Junction
- **Simulation** — live propagation, per-gate truth tables, full-circuit truth table, `Z` (hi-Z)
- **Editor** — ribbon UI, right-click menu, undo/redo, mirror X/Y, wire values, minimap,
  pan / zoom / snap-to-grid, duplicate, rename
- **Files** — Save / Save As / Open, portable circuit JSON export & import, autosaved drafts
- **Look** — 24 themes (dark + light), Midnight Navy by default

## Keyboard

`V` select · `W` wire · `X` erase · `Esc` cancel · `Del` delete · `Ctrl+Z` undo · `Ctrl+Y` redo ·
`Ctrl+D` duplicate · `Ctrl+S` save · `Ctrl+Shift+S` save as · `Ctrl+O` open · `Space`/`Enter` toggle switch ·
arrows nudge · `M` mirror X · `Shift+M` mirror Y · `F` fit · `G` grid · `Ctrl+F1` collapse ribbon ·
scroll zoom · right-click menu · `?` help

## Architecture

- **Windows app** — Wails v2 + Go, rendered by the system **WebView2** (no bundled Chromium, no Node runtime), NSIS installer
- **Web version** — the same `public/` files hosted on GitHub Pages
- **Simulation** — `public/logic.js`, one engine shared by the page and the Go backend (evaluated via pure-Go `goja`)
- **Backend** (desktop) — serves the UI and a JSON API (`/api/health`, `/api/circuits`, `/api/simulate`);
  data in `%LocalAppData%\NotFolk\`
- **No build scripts** ship with the app; releases contain prebuilt binaries

## Tests

```bash
node --test
```

`tests/logic.test.js` covers the risky parts: feedback loops (oscillator, ring, NOR/NAND latches,
seeded latch memory, junction loops), flip-flop clock edges (D/T/SR/JK exhaustive, register, counter
reset/wrap, shared clocks), and truth-table generation.

## Layout

```
public/        shared UI + simulation engine (shipped in the app)
wails-app/     Windows desktop host (Wails + Go + WebView2 + NSIS)
tests/         engine tests (node --test)
docs/          README media
```

## Requirements

- **Desktop:** Windows 10/11 + WebView2 (normally already installed)
- **Web:** any modern browser
