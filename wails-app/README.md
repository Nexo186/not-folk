# NOT FOLK — Windows desktop app

NOT-gate + folk; pun; Arabic wording for "not above or jump up" is attributed to the brief.
NOT FOLK is a **lightweight logic gate simulator**, not a build project.

Verified translations from attached screenshots:
- **Jump up** → **نط فوق**
- **not gate above** → **بوابة "لا" في الأعلى (NOT gate)**

## Download
Get **`NotFolk-amd64-installer.exe`** from GitHub Releases, or **`NotFolk-portable-win-x64.zip`**.
Install / unzip and launch **`NotFolk.exe`**. No build tools, no Node, no DIY setup.

## What's inside
- Same unmodified `public/` app + shared `logic.js` simulation engine.
- Wails v2 + Go + system **WebView2**; GPU acceleration disabled; no bundled Chromium.
- Go API + persistence + server-side shared-engine evaluation.
- Per-user data in `%LocalAppData%\NotFolk\`; exe can live in Program Files.

**No build scripts are included.** Release assets are prebuilt; no generated scaffolds, no temporary DIY artifacts.
Source developers can build themselves outside this repo, but nothing in the release requires it.
