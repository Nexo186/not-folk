# NOT FOLK

**NOT FOLK** — NOT-gate + folk; pun; Arabic for “not above or jump up” per the brief.
An interactive digital-logic playground: drop gates on a canvas, wire them together,
watch signals propagate, inspect truth tables. **A real app with a frontend + backend**,
lightweight Wails + Go + WebView2 desktop packaging. No build scripts, no DIY setup.

**Arabic translations (from attached Google Translate screenshots):**
- **Jump up** → **نط فوق**
- **not gate above** → **بوابة "لا" في الأعلى (NOT gate)**

The screenshots verify these translations; the *name pun* itself is separate.

---

## Download & run

**Windows x64:** download **`NotFolk-amd64-installer.exe`** from the
[Releases](https://github.com/Nexo186/not-folk/releases) page and run it.
The installer places **NOT FOLK** in your chosen folder, adds Start-Menu + Desktop shortcuts,
checks/creates WebView2 support, and includes an uninstaller. No build tools, no Node, no DIY setup.

- **Portable build** (optional release asset): download `NotFolk-portable-win-x64.zip`, unzip, run `NotFolk.exe`.
- **Data:** `%LocalAppData%\\NotFolk\\` (saved circuits + WebView2 profile); app files are not written to Program Files.
- **Requirements:** Windows 10/11 + Microsoft Edge WebView2 Runtime (normally already present; installer can fetch it).
- **No build scripts** are shipped or required. No DIY instructions, no generated scaffolds, no temporary artifacts uploaded.

---

## What you can do

**Gates** — AND, OR, NOT (inverter), NAND, NOR, XOR, XNOR, Buffer, **Tri-State Buffer**, **Comparator (A > B)**.

**Advanced components**
- **MUX 2:1** — `D0`, `D1`, `S` → `OUT`; selects `D0`/`D1` by `S`
- **MUX 4:1** — `D0..D3`, `S0`, `S1` → `OUT`; `S0`+`S1` (LSB/MSB) pick one of 4 inputs
- **DEMUX 1:2** — `D`, `S` → `Y0`, `Y1`; routes `D` to `Y0`/`Y1` by `S`
- **Decoder 2→4** — `A0`, `A1` → `Y0..Y3`; one-hot output for the binary address `A0`(LSB)+`A1`(MSB)
- **Half Adder** — `A`, `B` → `SUM`, `CARRY`
- **Full Adder** — `A`, `B`, `CIN` → `SUM`, `COUT`
- **BCD→7-Seg** — BCD `A0..A3` (0–9, LSB→MSB; invalid blank) → segment outputs `a b c d e f g`, ready to drive a **7-Segment Display**
- **ALU 4-Bit** — `A0..A3`, `B0..B3`, op-select `S0 S1 S2`, `CIN` → `F0..F3`, `COUT`, `ZERO`
  - `000` ADD `A+B+CIN` · `001` SUB `A−B` (`COUT`=no borrow) · `010` AND · `011` OR · `100` XOR · `101` NOT `A` · `110` SHL `A` · `111` SHR `A`
- Full per-component **truth tables** in the inspector for every gate + combinational component (incl. generated tables); sequential *characteristic tables* for the flip-flops

**Sequential · Clocked** — synchronous rising-edge components; outputs hold between edges; `Q`,`QN`(Q̅); `Qn+1` = next state in truth tables
- **SR Flip-Flop** — `S`, `R`, `CLK`: `S=1,R=0→Q=1` (set); `S=0,R=1→Q=0` (reset); `S=R=0` hold; `S=R=1` hold (`S=R=1` prohibited); `CLK` rising edge
- **D Flip-Flop** — `D`, `CLK` → `Q=D` on rising edge
- **T Flip-Flop** — `T`, `CLK`: `T=1` toggles `Q`, `T=0` holds on rising edge
- **JK Flip-Flop** — `J`, `K`, `CLK`: `00` hold · `01` reset · `10` set · `11` toggle on rising edge
- **Register 4-Bit** — `D0..D3`, `CLK` → `Q0..Q3`; captures the 4-bit word on rising edge
- **Counter 4-Bit** — `CLK`, `RESET` → `Q0..Q3`; `+1 mod 16` on rising edge; `RESET=1` clears (synchronous reset sampled at the edge); shares binary (not BCD) output
- Internal `q` + `lastClk` per component; saved + restored + snapshotted (undo/redo); **Clock** supplies edges
- Requires `Logic.stepCircuit` (added); app + server `/api/simulate` use it; **not** a combinational `evaluate()` only

**Example** — **Counter 4-Bit → BCD→7-Seg → 7-Segment**: counts `0..15`; segments for `0..9`, blank for `10..15`. (A BCD-only counter variant isn't included; wire `CIN`/logic or ask.)

**I/O & wiring**
- **Switch** input (toggle 0/1; click it, or select + `Space`/`Enter`)
- **Clock** — free-running square-wave source; output toggles automatically (~600 ms half-cycle); runs while the app is open
- **LED** output indicator (lights on `1`, off on `0`/`Z`, shows name)
- **7-Segment Display** — raw segment pins `a b c d e f g`, each lights one segment; *not* a BCD→7-seg decoder (wire segments directly, or build one)
- **Wire** connections: click output pin → input pin (one driver per input, fan-out allowed)
- **Junction** node: split one signal to many outputs; spare output slot auto-appears

**Simulation**
- Live propagation to a stable state each change (feedback-safe); **Run / Pause** signal-flow animation
- `0` (LOW) / `1` (HIGH) / `Z` (high-impedance, tri-state) / `—` (unconnected); tri-state `Z` renders amber-dashed
- **Truth table** for the selected/armed gate in the inspector
- **Circuit truth table**: enumerate every switch combination against all LED outputs
  (up to 8 inputs → 256 rows); the row matching current switch states is highlighted;
  outputs shown `1` / `0` / `Z` (hi-Z) / `-` (unconnected); `Z` / `hi-Z` values are preserved

**UX / layout**
- Modern dark IDE layout:
  - **Title bar** — brand, quick-access Undo/Redo, Run/Pause
  - **Office-style ribbon** — tabs **Home / View / Circuit / Help**, each with labeled command
    groups (Tools, Selection, Zoom, Canvas · Panels, Display, Theme · Project, Portable · Reference, About);
    collapsible body (`Ctrl+F1`, chevron, or double-click a tab)
  - **Component library** (left) — gates / advanced / sequential / I/O / wiring in a scannable grid,
    section headers, **search box**, click-to-arm placement, active-tool highlight
  - **Canvas** (center, full-bleed) — live **status bar**: hint, tool, components, wires,
    simulation state, zoom, canvas coordinates; empty-state onboarding
  - **Inspector** (right) — **tabs**: *Component* (type, live output, name, position, state,
    duplicate/delete, signal legend, toggle) · *Truth Table* (per-gate) · *Circuit Table* (full)
  - **Collapsible** library + inspector panels; responsive shrink at narrow widths
- **Right-click context menu** (scoped, ordered, divided):
  - *Component*: Duplicate · Mirror X · Mirror Y · Toggle switch (switches) · Rename… · Delete
  - *Wire*: Delete wire
  - *Canvas*: Fit to content · Reset zoom · Toggle grid snap · Clear selection
- **Mirror X / Mirror Y** (`M` / `Shift+M`): flips the drawing and pin positions (inputs/outputs swap sides);
  labels stay readable; saved with the circuit and preserved by duplicate/export/import
- **IDE view options** (View tab, persisted): Snap, Grid, Labels, Wire values, Animation,
  Minimap (click/drag to navigate), Status bar, Library/Inspector panels, Theme
- Click-to-place; drag to move; snap-to-grid (toggle **G**); click a switch to toggle
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`, also `Ctrl+Shift+Z`); **Duplicate** (`Ctrl+D`); **Delete**; rename components
- **Pan** (drag empty space / drag empty canvas), **zoom** (scroll, `+/−`, `Fit`), **Fit-to-content**
- **Keyboard shortcuts** (`?`), **Demo circuit**, **Clear**
- **Save / Save As / Open named circuits** (`Ctrl+S` saves in place once named; `Ctrl+Shift+S` always prompts);
  the current circuit name is shown in the title bar; drafts auto-saved to `localStorage`;
  every mutation (place / wire / delete / move / rename / toggle) persists + snapshots history
- **Export / Import portable circuit JSON** (`.json`): `format: "not-folk-circuit"`, `version: 1`, `app: "NOT FOLK"`,
  `exportedAt`, `components`, `wires`; import accepts NOT FOLK, saved-circuit, or `{circuit}` JSON; validates/sanitizes
  component type + finite id + fields, pins + wire refs, one driver per input, `label`, switch/`q`/`lastClk`, `outCount`;
  rejects unknown `format`, newer `version`, malformed JSON; restores flip-flop/register/counter state, junction, Clock;
  **Undo-safe**: records history, replaces canvas, resets redo, re-centers + saves draft; no cloud account required.

### Themes
**One layout, many color schemes.** The reworked layout ships with its original scheme as a
named theme — **Logic Dark (original)**, id `logic-dark`, the default — plus **23 more themes
modeled on popular IDEs, light + dark (24 total)**. Switch with the **Theme** picker in the app bar.

- **Dark:** VS Code Dark+, VS Code Dark Modern, One Dark Pro, Dracula, Nord, Monokai,
  GitHub Dark, Tokyo Night, Catppuccin Mocha, Gruvbox Dark, Solarized Dark, Night Owl,
  **Midnight Navy** (id `midnight-navy`; palette recovered from a screenshot)
- **Light:** VS Code Light+, GitHub Light, Solarized Light, Atom One Light, Catppuccin Latte,
  Gruvbox Light, VS Code Quiet Light, Tokyo Night Day, Nord Light, Material Light

- **Colors only** — nothing moves. Everything restyles through **CSS custom properties** in
  `public/style.css`; theme palettes live in `public/themes.js`. Your choice persists in `localStorage`.
- Add a theme: append `{ id, name, mode:'dark'|'light', vars:{ ... } }` in `themes.js`
  (copy an existing `mkDark`/`mkLight` entry); all 48 tokens are provided per theme.
- `LGThemes.apply('dracula')` from the console; `LGThemes.list('light')`, `LGThemes.THEMES`.

### Keyboard
`V` select · `W` wire · `X` erase · `Esc` cancel · `Del` delete · `Ctrl+Z` undo · `Ctrl+Y` redo ·
`Ctrl+D` duplicate · `Ctrl+S` save · `Ctrl+O` open · `Space`/`Enter` toggle switch · arrows nudge ·
`M` mirror X · `Shift+M` mirror Y · `Ctrl+F1` collapse ribbon · `F` fit · `G` grid · `scroll` zoom ·
right-click context menu · `?` help · `Ctrl+Shift+S` Save As.

---

## Project layout
```
not-folk/
├── public/              # frontend + simulation engine shipped in the app
│   ├── index.html       # app shell / layout
│   ├── style.css        # IDE theme; all colors are CSS variables
│   ├── themes.js        # 24 color themes (dark + light); applies CSS vars
│   ├── app.js           # canvas rendering + UI + interaction
│   └── logic.js         # SHARED simulation engine (UMD; browser + Go server)
├── wails-app/           # Windows desktop app (Wails + Go + WebView2 + NSIS source)
│   ├── main.go          # window + asset server wiring
│   ├── server.go        # in-process HTTP handler: static files, JSON API, persistence
│   ├── server_test.go   # API / rendering / persistence / simulation tests
│   └── go.mod
└── README.md
```

## Shared simulation engine — `public/logic.js`
One pure module is loaded in the browser as `window.Logic` and also evaluated server-side by the
Go backend through pure-Go `goja`, so frontend and backend always agree on semantics.

```js
Logic.evaluate(circuit)
// combinational fixed-point settle (clocked components read stored q)
// circuit = { components: [{id,type,x,y,state,outCount,label,q,lastClk}], wires:[{fc,fp,tc,tp}] }
// -> { outputs, wires, led }

Logic.stepCircuit(components, wires)
// one synchronous simulation step: combinational settle -> rising-edge sequential
// updates (q / lastClk mutated per component) -> settle; returns evaluate() shape
// sequential types: srflipflop dflipflop tflipflop jkflipflop register4 counter4
// Logic.SEQ lists them; app `evaluate()` uses stepCircuit; server `/api/simulate` uses it too

Logic.circuitTruthTable(circuit, { maxInputs: 8 })
// enumerate all switch combinations -> LED outputs
// -> { kind:'ok', inputs, outputs, rows:[{inputs, outputs, current}] }
//    or { kind:'empty-inputs' } | { kind:'empty-outputs' } | { kind:'too-many', ... }
```
Gate truth is defined once in `Logic.compute`. Values: `1`, `0`, `'Z'`, `null`.
Iterative settling (`evaluate` loops to a fixed point, capped) makes feedback loops safe.

## Local API (desktop app)

Served same-origin by the in-process Go server (`wails-app/server.go`), so there is no fixed port
and no separate backend process. CORS headers are present, responses are `application/json`.

| Method | Path | Description |
|---|---|---|
| `GET`    | `/api/health` | `{ ok: true, ... }` |
| `GET`    | `/api/circuits` | `{ circuits: [names] }` |
| `GET`    | `/api/circuits/:name` | load a saved circuit |
| `POST`   | `/api/circuits/:name` | save circuit JSON (persists to `%LocalAppData%\NotFolk\data\circuits.json`, atomic write) |
| `DELETE` | `/api/circuits/:name` | delete a saved circuit |
| `POST`   | `/api/simulate` | body = circuit JSON → `{ circuit, result }` (server-side evaluation with the shared engine) |

The backend **sanitizes** incoming circuits (valid types, finite ids, drops wires to unknown
pins/components) and stores data on disk. Saved-circuit names are sanitized.
The API is internal to the app; the JSON **Export / Import** buttons are the portable interface.

---

## Desktop app architecture

**Framework:** Wails v2 + Go, system WebView2 (no bundled Chromium, no Node, no npm).
**Frontend:** unmodified `public/`; **shared engine:** `public/logic.js` (also evaluated server-side in Go via pure-Go `goja`).
**Backend:** in-process Go server serves `public/`, injects `window.API_BASE=window.location.origin`;
JSON persistence `%LocalAppData%\\NotFolk\\data\\circuits.json` (atomic write, safe name, CORS);
**`GET` `/api/health`, `GET` `/api/circuits`, `GET`/`POST`/`DELETE` `/api/circuits/:name`, `POST` `/api/simulate`.**
`Logic.stepCircuit` is used server-side for `/api/simulate`, matching in-page evaluation.

**Release artifacts**
- `NotFolk-amd64-installer.exe` — NSIS installer, shortcuts, WebView2 check, uninstaller, `public/`
- `NotFolk.exe` + `public/` — portable layout, also zipped as `NotFolk-portable-win-x64.zip`
- source lives in `wails-app/`; **no build scripts** are included in the release repo or release assets

**Verified:** tests, render check inside WebView2, persistence, `/api/simulate`, installer + portable zip.
**Lightness (measured rendered, incl. shared WebView2 processes):** ~160 MB private total; app process ~53 MB;
**~17 MB** app on disk; **~8 MB** installer; GPU acceleration off; shared runtime — **not** a sub-100 MB claim.
Unverified: other OS, code signing, auto-update.

---

## Requirements
- **Windows 10/11 + WebView2** to run the desktop app (installed shortcut or portable `NotFolk.exe` + `public/`).
- No Node.js, no npm, no internet, no build tools required at runtime.
- Source tree is the project folder; `public/` contains the shared UI + logic; `wails-app/` contains the Wails host.
