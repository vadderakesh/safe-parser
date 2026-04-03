/**
 * SafeParser — Parser Module
 * Format detection, JSON/XML/YAML parsing, and best-effort beautifier
 */

// ═══ State ═══
let currentView = 'raw', parsedData = null, parsedType = null;
let debounceTimer = null, convertedOutput = null, convertedFormat = null;
let currentDiffMode = 'changes', lastDiffs = null, lastDiffTextA = '', lastDiffTextB = '';
let uploadTarget = null;


// ═══ Parsing ═══
function detectFormat(t) { t = t.trim(); if (!t) return null; if (t[0]==='{' || t[0]==='[') return 'json'; if (t[0]==='<') return 'xml'; return 'yaml'; }
function parseInput(text, fmt) {
  const f = fmt === 'auto' ? detectFormat(text) : fmt;
  if (!f) throw new Error('Could not detect format');
  if (f==='json') return { data: JSON.parse(text), type: 'json' };
  if (f==='xml') return { data: parseXML(text), type: 'xml' };
  if (f==='yaml') return { data: jsyaml.load(text), type: 'yaml' };
  throw new Error('Unknown format');
}
function parseXML(text) {
  const doc = new DOMParser().parseFromString(text, 'text/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error('Invalid XML: ' + err.textContent.substring(0, 200));
  return xmlToObj(doc.documentElement);
}
function xmlToObj(n) {
  const o = { _name: n.nodeName, _attributes: {}, _children: [], _text: '' };
  for (const a of n.attributes||[]) o._attributes[a.name] = a.value;
  for (const c of n.childNodes) {
    if (c.nodeType===1) o._children.push(xmlToObj(c));
    else if (c.nodeType===3) { const t=c.textContent.trim(); if(t) o._text+=t; }
  }
  return o;
}
function xmlObjToPlain(o) {
  if (!o._children.length && o._text) return o._text;
  if (!o._children.length) return {...o._attributes};
  const r = {...o._attributes};
  o._children.forEach(c => {
    const v = xmlObjToPlain(c);
    if (r[c._name]) { if (!Array.isArray(r[c._name])) r[c._name]=[r[c._name]]; r[c._name].push(v); }
    else r[c._name]=v;
  });
  return r;
}
function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ═══ Best-Effort Beautifier (formats even invalid data) ═══
function bestEffortBeautify(text, fmt) {
  if (fmt === 'xml') return beautifyXML(text);
  if (fmt === 'json') return beautifyJSON(text);
  // YAML: just return as-is since YAML is already whitespace-formatted
  return text;
}

function beautifyJSON(text) {
  let result = '';
  let indent = 0;
  let inString = false;
  let escaped = false;
  const step = '  ';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (escaped) { result += ch; escaped = false; continue; }
    if (ch === '\\' && inString) { result += ch; escaped = true; continue; }
    if (ch === '"') { inString = !inString; result += ch; continue; }
    if (inString) { result += ch; continue; }

    // Skip existing whitespace outside strings
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') continue;

    if (ch === '{' || ch === '[') {
      result += ch + '\n';
      indent++;
      result += step.repeat(indent);
    } else if (ch === '}' || ch === ']') {
      indent = Math.max(0, indent - 1);
      result += '\n' + step.repeat(indent) + ch;
    } else if (ch === ',') {
      result += ',\n' + step.repeat(indent);
    } else if (ch === ':') {
      result += ': ';
    } else {
      result += ch;
    }
  }
  return result;
}

function beautifyXML(text) {
  // Remove existing whitespace between tags, then re-indent
  let cleaned = text.replace(/>\s+</g, '><').trim();
  let result = '';
  let indent = 0;
  const step = '  ';
  let i = 0;

  while (i < cleaned.length) {
    if (cleaned[i] === '<') {
      // Read full tag
      let tag = '<';
      i++;
      while (i < cleaned.length && cleaned[i] !== '>') { tag += cleaned[i]; i++; }
      if (i < cleaned.length) { tag += '>'; i++; }

      const isClosing = tag.startsWith('</');
      const isSelfClosing = tag.endsWith('/>') || tag.startsWith('<?');

      if (isClosing) {
        indent = Math.max(0, indent - 1);
        result += step.repeat(indent) + tag + '\n';
      } else if (isSelfClosing) {
        result += step.repeat(indent) + tag + '\n';
      } else {
        result += step.repeat(indent) + tag + '\n';
        indent++;
      }
    } else {
      // Text content
      let text = '';
      while (i < cleaned.length && cleaned[i] !== '<') { text += cleaned[i]; i++; }
      text = text.trim();
      if (text) {
        result += step.repeat(indent) + text + '\n';
      }
    }
  }
  return result.trimEnd();
}

