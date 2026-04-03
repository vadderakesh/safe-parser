# 🛡 SafeParser

**A privacy-first, offline data parser and diff tool.**

Parse JSON, XML, and YAML with zero network calls. Compare any text with a powerful diff engine. All processing happens entirely in your browser.

🔗 **[Live Demo →](https://YOUR_USERNAME.github.io/safe-parser/)**

---

## Why SafeParser?

Most online parsers (jsonformatter.org, etc.) send your data to external servers. That's a **security and privacy risk**, especially with sensitive API responses, credentials, or production data.

SafeParser runs **100% client-side** — your data never leaves your browser. Verify it yourself: open DevTools → Network tab → zero requests.

## Features

### Parser
- **Auto-detection** — paste JSON, XML, or YAML and it's detected automatically
- **Tree view** — collapsible/expandable nodes with item counts
- **Raw view** — syntax-highlighted with **code folding** (click ▼ to collapse blocks)
- **Format conversion** — convert between JSON ↔ XML ↔ YAML (original stays left, converted appears right)
- **Search** — find keys and values with highlight (Ctrl+F)
- **Error handling** — invalid data is still beautified with a clean error message
- **Line numbers** — on all editor panels

### Diff Tool
- **Format-agnostic** — compare any text: JSON, XML, YAML, logs, config files, code, SQL, plain text
- **Three view modes:**
  - **Changes Only** — grouped list of added/removed lines
  - **Unified** — full content with red/green lines and dual line numbers (git-style)
  - **Side-by-Side** — two-column comparison with color highlighting

### General
- **File upload** — click 📂 or drag & drop files into any panel
- **Dark/Light theme** — toggle with persistence
- **Copy & Download** — export parsed or converted output
- **Resizable panels** — drag the divider between input/output
- **Keyboard shortcuts** — Ctrl+F for search
- **Mobile responsive** — works on tablets and phones

## Tech Stack

- **Pure HTML/CSS/JS** — no build step, no framework, no bundler
- **js-yaml** (CDN) — YAML parsing
- **Google Fonts** (CDN) — JetBrains Mono, DM Sans, Instrument Serif
- Zero other dependencies

## Project Structure

```
safe-parser/
├── index.html          # Main HTML structure
├── css/
│   └── styles.css      # All styles (themes, layout, components)
├── js/
│   ├── parser.js       # Format detection, parsing, beautifier
│   ├── renderer.js     # Syntax highlighting, tree view, code folding
│   ├── diff.js         # LCS diff engine, three view renderers
│   └── ui.js           # Theme, handlers, file upload, search, init
├── tests/
│   └── test-cases.md   # 86+ manual test cases across 22 categories
├── .gitignore
├── LICENSE
└── README.md
```

### Module Responsibilities

| File | Purpose |
|------|---------|
| `parser.js` | `detectFormat()`, `parseInput()`, `parseXML()`, `xmlToObj()`, `bestEffortBeautify()` |
| `renderer.js` | `renderRaw()`, `renderTree()`, `renderFoldableView()`, `toggleFold()`, syntax highlighters |
| `diff.js` | `diffLines()` (LCS), `renderChangesOnly()`, `renderUnified()`, `renderSideBySide()` |
| `ui.js` | Event handlers, theme, mode switching, file upload, search, resize, initialization |

## Deploy to GitHub Pages

1. **Create a GitHub repository** named `safe-parser`

2. **Push the code:**
   ```bash
   cd safe-parser
   git init
   git add .
   git commit -m "Initial commit: SafeParser v1.0"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/safe-parser.git
   git push -u origin main
   ```

3. **Enable GitHub Pages:**
   - Go to repository **Settings** → **Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** / **/ (root)**
   - Click **Save**

4. Your site will be live at `https://YOUR_USERNAME.github.io/safe-parser/` within a few minutes.

> **No build step needed.** GitHub Pages serves static files directly. The `index.html` in the root is picked up automatically.

## Development

No build tools required. Just open `index.html` in a browser:

```bash
# Option 1: Direct file open
open index.html

# Option 2: Local server (avoids CORS issues with file://)
python3 -m http.server 8080
# Then visit http://localhost:8080
```

### Script Load Order

Scripts must load in this order (defined in `index.html`):

1. `js-yaml` (CDN) — external dependency
2. `js/parser.js` — no dependencies on other app modules
3. `js/renderer.js` — uses functions from `parser.js`
4. `js/diff.js` — standalone
5. `js/ui.js` — uses functions from all above modules, runs initialization

## Testing

See `tests/test-cases.md` for 86+ test cases covering:

- Format detection (9 cases)
- JSON/XML/YAML parsing (27 cases)
- Syntax highlighting (14 cases)
- Tree view & code folding (11 cases)
- Format conversion (9 cases)
- Diff engine & views (38 cases)
- File upload & drag-drop (10 cases)
- Search (8 cases)
- Edge cases: XSS, Unicode, performance (10 cases)

## License

MIT — see [LICENSE](LICENSE)
