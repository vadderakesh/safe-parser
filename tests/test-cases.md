# SafeParser — Comprehensive Test Cases
**86 cases across 16 categories**

---

## 1. Format Detection (`detectFormat`)

| # | Input | Expected | Rationale |
|---|-------|----------|-----------|
| 1.1 | `'{"key": "value"}'` | `'json'` | Starts with `{` |
| 1.2 | `'[1, 2, 3]'` | `'json'` | Starts with `[` |
| 1.3 | `'  \n  {"key": 1}'` | `'json'` | Leading whitespace trimmed, starts with `{` |
| 1.4 | `'<root/>'` | `'xml'` | Starts with `<` |
| 1.5 | `'  <?xml version="1.0"?><r/>'` | `'xml'` | XML declaration, starts with `<` |
| 1.6 | `'key: value'` | `'yaml'` | Fallback — not JSON or XML |
| 1.7 | `'- item1\n- item2'` | `'yaml'` | YAML list, starts with `-` |
| 1.8 | `''` | `null` | Empty string |
| 1.9 | `'   \n\t  '` | `null` | Whitespace only |

---

## 2. JSON Parsing

| # | Input | Expected | Description |
|---|-------|----------|-------------|
| 2.1 | `'{"a": 1}'` | `{data: {a:1}, type:'json'}` | Simple object |
| 2.2 | `'[1, "two", null, true, false]'` | Array with 5 mixed-type elements | Mixed types |
| 2.3 | `'{"a":{"b":{"c":42}}}'` | Nested `a.b.c === 42` | Deep nesting |
| 2.4 | `'{"esc": "line\\nnew"}'` | String contains literal `\n` | Escape sequences |
| 2.5 | `'{"empty": {}, "arr": []}'` | Both empty containers preserved | Empty containers |
| 2.6 | `'{"n": 1e10}'` | `n === 10000000000` | Scientific notation |
| 2.7 | `'{invalid}'` | **Throws** SyntaxError | Invalid JSON |
| 2.8 | `'{"a": 1,}'` | **Throws** SyntaxError | Trailing comma |
| 2.9 | `''` | **Throws** "Could not detect format" | Empty input |
| 2.10 | `'{"uni": "日本語🎉"}'` | Unicode + emoji preserved | Unicode |

---

## 3. XML Parsing

| # | Input | Expected | Description |
|---|-------|----------|-------------|
| 3.1 | `'<root>hello</root>'` | `_name:'root', _text:'hello', _children:[]` | Text node |
| 3.2 | `'<item id="5"/>'` | `_attributes:{id:'5'}, _children:[], _text:''` | Attribute + self-close |
| 3.3 | `'<a><b>1</b><c>2</c></a>'` | `_children.length === 2` | Multiple children |
| 3.4 | `'<r x="1" y="2"/>'` | Both attributes in `_attributes` | Multiple attributes |
| 3.5 | `'<r>  text  </r>'` | `_text === 'text'` (trimmed) | Whitespace trimmed |
| 3.6 | `'<a><b><c>deep</c></b></a>'` | 3 levels, leaf `_text === 'deep'` | Deep nesting |
| 3.7 | `'not xml'` forced as xml | **Throws** "Invalid XML" | Invalid XML |
| 3.8 | `'<root><unclosed>'` | **Throws** "Invalid XML" | Malformed |
| 3.9 | `'<item/>'` | `_children:[], _text:''` | Self-closing, no content |

---

## 4. YAML Parsing

| # | Input | Expected | Description |
|---|-------|----------|-------------|
| 4.1 | `'key: value'` | `{key: 'value'}` | Simple key-value |
| 4.2 | `'- a\n- b\n- c'` | `['a','b','c']` | List |
| 4.3 | `'n:\n  a: 1\n  b: 2'` | `{n:{a:1,b:2}}` | Nested object |
| 4.4 | `'val: null'` | `{val: null}` | Null |
| 4.5 | `'flag: true'` | `{flag: true}` | Boolean |
| 4.6 | `'num: 42'` | `{num: 42}` | Number |
| 4.7 | `'str: "hello"'` | `{str: 'hello'}` | Quoted string |
| 4.8 | `'a:\n  - 1\n  - 2'` | `{a: [1,2]}` | Nested list |

---

## 5. Syntax Highlighting — JSON Tokenizer

| # | Input JSON string | Check | Description |
|---|-------------------|-------|-------------|
| 5.1 | `'{"key": "val"}'` | `"key"` wrapped with `--key-color`, `"val"` with `--string-color` | Key vs value |
| 5.2 | `'{"n": 42}'` | `42` wrapped with `--number-color` | Number |
| 5.3 | `'{"b": true}'` | `true` wrapped with `--bool-color` | Boolean true |
| 5.4 | `'{"b": false}'` | `false` wrapped with `--bool-color` | Boolean false |
| 5.5 | `'{"x": null}'` | `null` wrapped with `--null-color` + italic | Null |
| 5.6 | `'{"h": "<script>"}'` | `<` → `&lt;`, `>` → `&gt;` in output | XSS prevention |
| 5.7 | `'{"a": "x&y"}'` | `&` → `&amp;` in output | Ampersand escape |
| 5.8 | `'{"e": "a\\nb"}'` | Backslash preserved in string token | Escape chars |
| 5.9 | `'{"s": 1.5e10}'` | Scientific notation gets `--number-color` | Sci notation |
| 5.10 | `'{"n": -42}'` | Negative sign included in number token | Negative |

---

## 6. Syntax Highlighting — XML Tokenizer

| # | Input XML string | Check | Description |
|---|-----------------|-------|-------------|
| 6.1 | `'<root>text</root>'` | Tags wrapped in `--tag-color` styled `<b>` | Tag coloring |
| 6.2 | `'<item id="5"/>'` | Entire tag including attribute colored | Attribute in tag |
| 6.3 | `'<a><b>inner</b></a>'` | Both `<a>`, `<b>`, closing tags colored | Nested tags |
| 6.4 | No literal `<span` or `<style=` visible as text | Verify no raw HTML leaks into display | Rendering correctness |

---

## 7. Tree View Rendering

| # | Input Data | Expected Behavior | Description |
|---|-----------|-------------------|-------------|
| 7.1 | `{a: 1}` | Key `"a"` in key-color, `1` in number-color | Simple object |
| 7.2 | `[1, 2, 3]` | Shows `[` with "3 items" badge | Array count |
| 7.3 | `{a: {b: {c: 1}}}` | 3 expandable/collapsible levels | Nesting |
| 7.4 | `null` | Shows `null` italic in null-color | Null leaf |
| 7.5 | `{a: "hello"}` | `"hello"` in string-color | String leaf |
| 7.6 | `{a: true}` | `true` in bool-color | Boolean leaf |
| 7.7 | `{}` | Shows `{` with "0 keys" | Empty object |
| 7.8 | `[]` | Shows `[` with "0 items" | Empty array |

---

## 8. Tree Toggle (`toggleNode`)

| # | Action | Expected | Description |
|---|--------|----------|-------------|
| 8.1 | Click ▼ on expanded node | Children `display:none`, arrow rotates -90° | Collapse |
| 8.2 | Click ▼ on collapsed node | Children `display:''`, arrow back to 0° | Expand |
| 8.3 | Collapse parent → expand parent | Children in same state as before | State preserved |

---

## 9. Format Conversion

| # | Parsed Input | Target | Expected Output | Description |
|---|-------------|--------|----------------|-------------|
| 9.1 | JSON `{a:1}` | `yaml` | `a: 1\n` | JSON→YAML |
| 9.2 | JSON `{a:1}` | `xml` | Contains `<root>` and `<a>1</a>` | JSON→XML |
| 9.3 | YAML `a: 1` | `json` | `{\n  "a": 1\n}` | YAML→JSON |
| 9.4 | JSON `{a:[1,2]}` | `yaml` | YAML list with `- 1` and `- 2` | Array conversion |
| 9.5 | JSON `{a:null}` | `yaml` | Contains `a: null` | Null conversion |
| 9.6 | No data parsed | any | Toast "Nothing to convert" | Empty guard |
| 9.7 | After conversion | Edit input | `convertedOutput` resets to null | Reset on edit |
| 9.8 | After conversion | Copy button | Copies converted text, not original | Copy uses converted |
| 9.9 | After conversion | Download | Downloads with target format extension | Download ext correct |

---

## 10. Structural Diff Engine (`computeDiff`)

| # | Object A | Object B | Expected | Description |
|---|----------|----------|----------|-------------|
| 10.1 | `{a:1}` | `{a:1}` | `[]` empty | Identical |
| 10.2 | `{a:1}` | `{a:2}` | `[{type:'changed', path:'a', old:1, new:2}]` | Value changed |
| 10.3 | `{a:1}` | `{a:1,b:2}` | `[{type:'added', path:'b', new:2}]` | Key added |
| 10.4 | `{a:1,b:2}` | `{a:1}` | `[{type:'removed', path:'b', old:2}]` | Key removed |
| 10.5 | `{a:{b:1}}` | `{a:{b:2}}` | `[{type:'changed', path:'a.b'}]` | Nested change |
| 10.6 | `[1,2,3]` | `[1,2,3,4]` | `[{type:'added', path:'[3]'}]` | Array append |
| 10.7 | `[1,2,3]` | `[1,2]` | `[{type:'removed', path:'[2]'}]` | Array shrink |
| 10.8 | `{a:"str"}` | `{a:42}` | `[{type:'changed', path:'a'}]` | Type change |
| 10.9 | `{a:null}` | `{a:1}` | `[{type:'changed', path:'a'}]` | Null→value |
| 10.10 | `{a:[]}` | `{a:{}}` | `[{type:'changed', path:'a'}]` | Array→object |
| 10.11 | `{}` | `{}` | `[]` empty | Two empty objects |
| 10.12 | `{a:{b:{c:1}}}` | `{a:{b:{c:2}}}` | `[{type:'changed', path:'a.b.c'}]` | Deep nested |

---

## 11. Line-Level Diff (`diffLines`)

| # | Lines A | Lines B | Expected | Description |
|---|---------|---------|----------|-------------|
| 11.1 | `['a','b','c']` | `['a','b','c']` | 3× `equal` | Identical |
| 11.2 | `['a','b']` | `['a','b','c']` | 2× `equal`, 1× `add` | Append |
| 11.3 | `['a','b','c']` | `['a','c']` | equal, remove, equal | Middle removed |
| 11.4 | `['a']` | `['b']` | 1× remove, 1× add | Full replace |
| 11.5 | `[]` | `['a']` | 1× `add` | Empty→one |
| 11.6 | `['a']` | `[]` | 1× `remove` | One→empty |
| 11.7 | `['a','b','c']` | `['a','x','c']` | equal, remove, add, equal | Middle changed |

---

## 12. Diff View: Changes Only (`renderChangesOnly`)

| # | Scenario | Expected | Description |
|---|----------|----------|-------------|
| 12.1 | Diffs with 2 added, 1 removed, 1 changed | Three sections: "Added" (2 items), "Removed" (1), "Changed" (1) | Grouped by type |
| 12.2 | Each added item | Green background, `+` prefix, path shown, value shown | Add styling |
| 12.3 | Each removed item | Red background, `−` prefix, path shown, value shown | Remove styling |
| 12.4 | Each changed item | Yellow background, `~` prefix, then old (red) and new (green) indented | Change styling |
| 12.5 | Empty diffs `[]` | Shows "No differences found" with checkmark | Identical state |
| 12.6 | Stats bar | Shows correct count of added/removed/changed/total | Stats accuracy |
| 12.7 | Nested path `a.b.c` | Path displayed as `a.b.c` | Path display |
| 12.8 | Array path `[0]` | Path displayed as `[0]` | Array index path |
| 12.9 | Null value in diff | Shows `null` in italic null-color | Null formatting |
| 12.10 | String value in diff | Shows `"value"` in string-color | String formatting |
| 12.11 | Object value in diff | Shows JSON.stringify of object | Object formatting |

---

## 13. Diff View: Unified (`renderUnified`)

| # | Scenario | Expected | Description |
|---|----------|----------|-------------|
| 13.1 | Header row | Shows "--- Original (A) · N lines" and "+++ Modified (B) · M lines" | Header |
| 13.2 | Unchanged line | Full opacity, both A and B line numbers shown | Context line |
| 13.3 | Removed line | Red background, A line number shown, B shows `·`, prefix `- ` | Removed line |
| 13.4 | Added line | Green background, A shows `·`, B line number shown, prefix `+ ` | Added line |
| 13.5 | Line number sequence | A numbers increment only for equal+remove, B only for equal+add | Number accuracy |
| 13.6 | Empty diffs | Shows "No differences found" | Identical state |
| 13.7 | Stats bar | Correct counts shown | Stats |
| 13.8 | Large input (50+ lines) | All lines rendered, scrollable | Scroll handling |
| 13.9 | XML inputs | Auto-converted to JSON for line comparison, falls back to Changes Only on error | XML handling |

---

## 14. Diff View: Side-by-Side (`renderSideBySide`)

| # | Scenario | Expected | Description |
|---|----------|----------|-------------|
| 14.1 | Layout | Two columns: "Original (A)" left, "Modified (B)" right, separated by border | Structure |
| 14.2 | Unchanged line | Same text on both sides, no background color, line numbers both shown | Context |
| 14.3 | Removed line | Left: red background with line number and content. Right: grey empty placeholder | Removed |
| 14.4 | Added line | Left: grey empty placeholder. Right: green background with line number and content | Added |
| 14.5 | Changed line (remove+add pair) | Left: yellow background with old text. Right: yellow background with new text | Changed |
| 14.6 | Line numbers | Left numbers increment for non-empty left rows. Right same for right | Numbers |
| 14.7 | Empty diffs | Shows "No differences found" | Identical |
| 14.8 | Stats bar | Correct counts | Stats |

---

## 15. Diff Mode Switching (`setDiffMode`)

| # | Action | Expected | Description |
|---|--------|----------|-------------|
| 15.1 | Click "Changes Only" | `dmChanges` gets `.active`, others lose it, result re-renders | Tab activate |
| 15.2 | Click "Unified" | `dmUnified` gets `.active`, result shows unified view | Tab activate |
| 15.3 | Click "Side-by-Side" | `dmSbs` gets `.active`, result shows side-by-side | Tab activate |
| 15.4 | Switch modes without editing input | Same diff data, no re-parsing, just re-render | Performance |
| 15.5 | Switch mode with no data | No crash, empty state preserved | Empty guard |

---

## 16. Copy Diff Result (`copyDiffResult`)

| # | State | Action | Expected | Description |
|---|-------|--------|----------|-------------|
| 16.1 | Diff computed, Changes Only view | Click Copy | Clipboard contains text of all changes grouped by section | Copy changes |
| 16.2 | Diff computed, Unified view | Click Copy | Clipboard contains full unified diff with +/- prefixes and line numbers | Copy unified |
| 16.3 | Diff computed, Side-by-Side view | Click Copy | Clipboard contains both columns as text | Copy sbs |
| 16.4 | No diff computed (empty panels) | Click Copy | Toast "Nothing to copy" | Empty guard |
| 16.5 | `navigator.clipboard` unavailable | Click Copy | Fallback to `execCommand('copy')`, toast "Diff copied" | Fallback |

---

## 17. File Upload

| # | Action | Expected | Description |
|---|--------|----------|-------------|
| 17.1 | Click 📂 Upload on parser input → select `.json` | Content loaded, parsed as JSON, gutter updated | Click upload JSON |
| 17.2 | Click 📂 Upload on parser input → select `.xml` | Content loaded, parsed as XML | Click upload XML |
| 17.3 | Click 📂 Upload on parser input → select `.yaml` | Content loaded, parsed as YAML | Click upload YAML |
| 17.4 | Click 📂 Upload on diff A panel → select file | Content loaded into A, diff recalculated, gutter updated | Diff A upload |
| 17.5 | Click 📂 Upload on diff B panel → select file | Content loaded into B, diff recalculated, gutter updated | Diff B upload |
| 17.6 | Drag `.json` file onto parser input | Drop zone appears (blue dashed), file loaded on drop | Drag and drop |
| 17.7 | Drag file over → drag away without dropping | Drop zone disappears | Drag cancel |
| 17.8 | Upload file > 10MB | Toast "File too large (max 10MB)" | Size limit |
| 17.9 | Drag file onto diff A area | Loaded into A textarea, diff recalculated | Diff A drag-drop |
| 17.10 | Drag file onto diff B area | Loaded into B textarea, diff recalculated | Diff B drag-drop |

---

## 18. Search (`performSearch` via Ctrl+F)

| # | Parsed Data | Query | Expected | Description |
|---|-------------|-------|----------|-------------|
| 18.1 | `{name:"hello"}` | `hello` | 1 match highlighted with yellow `<mark>` | Value match |
| 18.2 | `{name:"test"}` | `name` | 1 match (key) highlighted | Key match |
| 18.3 | `{a:1, b:2}` | `xyz` | "No matches" shown | No results |
| 18.4 | `{a:"abc", b:"abcdef"}` | `abc` | 2 matches highlighted | Multiple matches |
| 18.5 | `{a:"test"}` | (empty string) | Resets to normal render | Empty resets |
| 18.6 | `{a:"a.b+c"}` | `a.b+c` | 1 match (special chars escaped in regex) | Regex safety |
| 18.7 | Press Ctrl+F | Search bar appears, input focused | Toggle open |
| 18.8 | Press Ctrl+F again / click ✕ | Search bar hidden, query cleared, output reset | Toggle close |

---

## 19. Copy & Download (Parser)

| # | State | Action | Expected | Description |
|---|-------|--------|----------|-------------|
| 19.1 | JSON parsed | Copy | Clipboard = `JSON.stringify(data, null, 2)` | Copy JSON |
| 19.2 | XML parsed | Copy | Clipboard = reconstructed XML string | Copy XML |
| 19.3 | After converting JSON→YAML | Copy | Clipboard = YAML text | Copy converted |
| 19.4 | Nothing parsed | Copy | Toast "Nothing to copy" | Empty guard |
| 19.5 | JSON parsed | Download | File `parsed.json` downloaded | Download JSON |
| 19.6 | After converting to YAML | Download | File `parsed.yaml` downloaded | Download ext |
| 19.7 | Nothing parsed | Download | Toast "Nothing to download" | Empty guard |

---

## 20. Line Number Gutters

| # | Action | Expected | Description |
|---|--------|----------|-------------|
| 20.1 | Paste 10-line JSON into parser input | Gutter shows numbers 1–10 | Line count |
| 20.2 | Type additional lines | Gutter updates on each input event | Live update |
| 20.3 | Clear input | Gutter resets to just `1` | Clear reset |
| 20.4 | Load sample (parser) | Gutter shows correct line count for sample data | Sample load |
| 20.5 | Load sample (diff) | Both A and B gutters show correct counts | Diff sample |
| 20.6 | Upload file into parser | Gutter updates to match file line count | Upload update |
| 20.7 | Scroll textarea down | Gutter scrolls in sync with textarea | Scroll sync |
| 20.8 | Paste into diff A | Diff A gutter updates | Diff A gutter |
| 20.9 | Paste into diff B | Diff B gutter updates | Diff B gutter |

---

## 21. UI State Management

| # | Action | Expected | Description |
|---|--------|----------|-------------|
| 21.1 | Switch Parser → Diff → Parser | Parser input/output preserved | Tab switch |
| 21.2 | Type in parser input | Status bar char count and line count update | Live counts |
| 21.3 | Parse valid JSON | Green status dot, "Parsed as JSON successfully" | Success |
| 21.4 | Parse invalid input | Red status dot, error banner visible with message | Error state |
| 21.5 | Clear input | Grey dot, "Ready", error banner hidden | Reset |
| 21.6 | Toggle theme | All colors switch, saved in `localStorage('sp-theme')` | Theme persist |
| 21.7 | Swap diff inputs | A↔B values swapped, diff recalculated, toast "Swapped" | Swap |
| 21.8 | Edit input after conversion | `convertedOutput` → null, normal parse resumes | Convert reset |
| 21.9 | Resize panel via drag handle | Input panel width changes, respects 200px min | Resize |

---

## 22. Edge Cases

| # | Input | Expected | Description |
|---|-------|----------|-------------|
| 22.1 | JSON with 10,000 keys | Parses without crash, tree renders | Performance |
| 22.2 | 50-level deep nesting | Parses, tree expandable at each level | Deep nesting |
| 22.3 | `{"xss": "<script>alert(1)</script>"}` | `<script>` escaped to `&lt;script&gt;` in all views | XSS prevention |
| 22.4 | `{"emoji": "🎉🚀"}` | Emoji preserved and displayed correctly | Unicode emoji |
| 22.5 | YAML multi-line: `a: |\n  line1\n  line2` | Parsed with newlines preserved | Multi-line YAML |
| 22.6 | Empty JSON `{}` | Parsed, tree shows "0 keys", raw shows `{}` | Minimal valid |
| 22.7 | Empty array `[]` | Parsed, tree shows "0 items" | Minimal array |
| 22.8 | `"just a string"` | Detected as JSON, parsed as string primitive | String literal |
| 22.9 | Very long single line (10,000 chars) | Renders without layout break, scrollable | Long line |
| 22.10 | Identical diff inputs | All three views show "No differences found" | No-diff state |
