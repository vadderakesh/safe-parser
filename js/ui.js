/**
 * SafeParser — UI Module
 * Theme, mode switching, search, event handlers, file upload, samples, resize, and initialization
 */

// ═══ Theme ═══
function toggleTheme() {
  const l = document.body.getAttribute('data-theme') === 'light';
  document.body.setAttribute('data-theme', l ? 'dark' : 'light');
  localStorage.setItem('sp-theme', l ? 'dark' : 'light');
}
(function(){ const s = localStorage.getItem('sp-theme'); if (s) document.body.setAttribute('data-theme', s); })();

// ═══ Mode Switch ═══
function switchMode(m) {
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === m));
  document.getElementById('parserView').classList.toggle('hidden', m !== 'parser');
  document.getElementById('diffView').classList.toggle('hidden', m !== 'diff');
}


// ═══ Search ═══
function toggleSearch(){const b=document.getElementById('searchBar');b.classList.toggle('hidden');if(!b.classList.contains('hidden'))document.getElementById('searchInput').focus();else{document.getElementById('searchInput').value='';if(parsedData)renderOutput();}}
function performSearch(q){
  if(!parsedData){return;}
  // Always re-render clean output first to remove stale highlights
  renderOutput();
  if(!q.trim()){document.getElementById('searchInfo').textContent='';return;}
  const el=document.getElementById('outputContent');
  const html=el.innerHTML;
  const rx=new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`,'gi');
  let c=0;
  el.innerHTML=html.replace(/>([^<]*)</g,(m,t)=>{
    const r=t.replace(rx,match=>{c++;return`<mark style="background:var(--yellow);color:#000;border-radius:2px;padding:0 2px">${match}</mark>`;});
    return`>${r}<`;
  });
  document.getElementById('searchInfo').textContent=c?`${c} matches`:'No matches';
}

// ═══ Handlers ═══
function setView(v){currentView=v;document.getElementById('viewTreeBtn').classList.toggle('active',v==='tree');document.getElementById('viewRawBtn').classList.toggle('active',v==='raw');if(parsedData)renderOutput();}
function setDiffMode(m){
  currentDiffMode=m;
  document.getElementById('dmChanges').classList.toggle('active',m==='changes');
  document.getElementById('dmUnified').classList.toggle('active',m==='unified');
  document.getElementById('dmSbs').classList.toggle('active',m==='sbs');
  if(lastDiffs)renderDiffWithMode();
}
function handleInput(){
  const text=document.getElementById('inputEditor').value,err=document.getElementById('errorBanner'),out=document.getElementById('outputContent'),dot=document.getElementById('statusDot'),st=document.getElementById('statusText');
  updateCounts(text);convertedOutput=null;convertedFormat=null;
  if(!text.trim()){out.innerHTML='<div class="empty-state"><div class="empty-icon">⟐</div><div class="empty-text">Paste data or upload a file to parse</div><div class="empty-hint">Auto-detects JSON, XML, and YAML</div></div>';err.classList.remove('visible');dot.className='status-indicator empty';st.textContent='Ready';parsedData=null;parsedType=null;return;}
  try{const r=parseInput(text,'auto');parsedData=r.data;parsedType=r.type;err.classList.remove('visible');dot.className='status-indicator';st.textContent=`Parsed as ${r.type.toUpperCase()} successfully`;renderOutput();}
  catch(e){
    err.classList.remove('visible');
    dot.className='status-indicator error';
    st.textContent='Parse error';
    parsedData=null;parsedType=null;
    // Clean up error message - strip verbose position/line/column details
    const rawMsg=e.message||'Unknown error';
    const cleanMsg=rawMsg.replace(/\s*\(line \d+.*?\)/gi,'').replace(/\s+at position \d+/gi,'').replace(/\s+in JSON/gi,'').trim();
    // Best-effort beautify
    const fmt=detectFormat(text);
    const beautified=bestEffortBeautify(text,fmt);
    let linesHtml='';
    beautified.split('\n').forEach((line,i)=>{
      const ln=i+1;
      const escaped=escapeHtml(line);
      linesHtml+=`<div style="display:flex;min-height:20.8px"><span style="min-width:40px;padding:0 8px 0 0;text-align:right;color:var(--text-muted);font-size:11px;user-select:none;flex-shrink:0;border-right:1px solid var(--border)">${ln}</span><span style="padding:0 12px;white-space:pre-wrap;word-break:break-word;">${escaped}</span></div>`;
    });
    out.innerHTML=`<div style="margin:12px;padding:10px 14px;background:var(--red-bg);border:1px solid rgba(248,81,73,0.3);border-radius:8px;font-size:12px;color:var(--red);font-family:var(--font-mono)"><div style="font-weight:700">⚠ Parse Error: ${escapeHtml(cleanMsg)}</div></div><div style="font-family:var(--font-mono);font-size:13px;line-height:1.6">${linesHtml}</div>`;
  }
}
function renderOutput(){
  const el=document.getElementById('outputContent');
  if(currentView==='tree'){el.innerHTML=renderTree(parsedData,parsedType);return;}
  // Raw view with line numbers and code folding
  if(parsedType==='xml'){
    const xmlStr=objToXML(parsedData,0);
    el.innerHTML=renderFoldableView(xmlStr,'xml');
  } else {
    const jsonStr=JSON.stringify(parsedData,null,2);
    el.innerHTML=renderFoldableView(jsonStr,'json');
  }
}

function renderFoldableView(text,fmt){
  const lines=text.split('\n');
  // Find fold regions: lines that open a block
  const foldMap=buildFoldMap(lines,fmt);
  let html='<div style="font-family:var(--font-mono);font-size:13px;line-height:1.6">';
  lines.forEach((line,i)=>{
    const ln=i+1;
    const foldEnd=foldMap[i]; // if this line starts a fold, foldEnd is the closing line index
    const hasFold=foldEnd!==undefined;
    const fid=hasFold?'fold_'+ln:'';
    const highlighted=fmt==='xml'?highlightXMLLine(line):highlightJSONLine(line);
    // Line container
    html+=`<div class="rv-line" id="rl_${ln}">`;
    // Gutter: line number + fold toggle
    html+=`<span class="rv-gutter">`;
    if(hasFold){
      html+=`<span class="rv-fold-btn" id="fb_${ln}" onclick="toggleFold(${ln},${foldEnd+1})" title="Click to fold/unfold">▼</span>`;
    } else {
      html+=`<span class="rv-fold-spacer"></span>`;
    }
    html+=`<span class="rv-ln">${ln}</span>`;
    html+=`</span>`;
    // Content
    html+=`<span class="rv-content">${highlighted}</span>`;
    html+=`</div>`;
  });
  html+='</div>';
  return html;
}

function buildFoldMap(lines,fmt){
  const map={};
  if(fmt==='json'){
    // Stack-based: find matching brackets
    const stack=[];
    lines.forEach((line,i)=>{
      const trimmed=line.trimEnd();
      for(let c=0;c<trimmed.length;c++){
        const ch=trimmed[c];
        // Skip strings
        if(ch==='"'){c++;while(c<trimmed.length&&trimmed[c]!=='"'){if(trimmed[c]==='\\')c++;c++;}continue;}
        if(ch==='{'||ch==='[') stack.push({ch,line:i});
        else if(ch==='}'||ch===']'){
          if(stack.length){
            const open=stack.pop();
            // Only create fold if it spans multiple lines
            if(i>open.line) map[open.line]=i;
          }
        }
      }
    });
  } else {
    // XML: match open/close tags
    const stack=[];
    lines.forEach((line,i)=>{
      const trimmed=line.trim();
      const openMatch=trimmed.match(/^<([\w:-]+)[\s>]/);
      const closeMatch=trimmed.match(/^<\/([\w:-]+)/);
      const selfClose=trimmed.endsWith('/>');
      if(closeMatch&&stack.length){
        // Find matching open
        for(let s=stack.length-1;s>=0;s--){
          if(stack[s].tag===closeMatch[1]){
            if(i>stack[s].line) map[stack[s].line]=i;
            stack.splice(s,1);
            break;
          }
        }
      } else if(openMatch&&!selfClose&&!trimmed.startsWith('</')){
        stack.push({tag:openMatch[1],line:i});
      }
    });
  }
  return map;
}

function highlightJSONLine(line){
  // Highlight a single line of JSON
  let r='',i=0;const len=line.length;
  while(i<len){
    const c=line[i];
    if(c==='"'){
      let s='"';i++;
      while(i<len&&line[i]!=='"'){if(line[i]==='\\'){s+=line[i]+(line[i+1]||'');i+=2;}else{s+=line[i];i++;}}
      s+='"';i++;
      const e=s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      let j=i;while(j<len&&(line[j]===' '||line[j]==='\t'))j++;
      r+=line[j]===':'?'<span style="color:var(--key-color)">'+e+'</span>':'<span style="color:var(--string-color)">'+e+'</span>';
    }else if(c==='-'||(c>='0'&&c<='9')){
      let n='';while(i<len&&/[\d.eE+\-]/.test(line[i])){n+=line[i];i++;}
      r+='<span style="color:var(--number-color)">'+n+'</span>';
    }else if(line.substr(i,4)==='true'){r+='<span style="color:var(--bool-color)">true</span>';i+=4;}
    else if(line.substr(i,5)==='false'){r+='<span style="color:var(--bool-color)">false</span>';i+=5;}
    else if(line.substr(i,4)==='null'){r+='<span style="color:var(--null-color);font-style:italic">null</span>';i+=4;}
    else{r+=(c==='<'?'&lt;':c==='>'?'&gt;':c==='&'?'&amp;':c);i++;}
  }
  return r;
}

function highlightXMLLine(line){
  let r='',i=0;
  while(i<line.length){
    if(line[i]==='<'){
      let tag='<';i++;
      while(i<line.length&&line[i]!=='>'){tag+=line[i];i++;}
      if(i<line.length){tag+='>';i++;}
      r+='<b style="color:var(--tag-color);font-weight:normal">'+tag.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</b>';
    }else{
      let txt='';while(i<line.length&&line[i]!=='<'){txt+=line[i];i++;}
      r+=escapeHtml(txt);
    }
  }
  return r;
}

function toggleFold(startLine,endLine){
  const btn=document.getElementById('fb_'+startLine);
  const isCollapsed=btn.textContent==='▶';
  btn.textContent=isCollapsed?'▼':'▶';
  btn.style.transform=isCollapsed?'':'';
  // Show/hide lines between start+1 and end (inclusive)
  for(let ln=startLine+1;ln<=endLine;ln++){
    const el=document.getElementById('rl_'+ln);
    if(el) el.style.display=isCollapsed?'':'none';
  }
  // If collapsing, add a summary after the start line
  const summaryId='fs_'+startLine;
  const existing=document.getElementById(summaryId);
  if(isCollapsed){
    // Remove summary
    if(existing) existing.remove();
  } else {
    // Add summary showing "... N lines folded"
    if(!existing){
      const count=endLine-startLine;
      const summary=document.createElement('div');
      summary.id=summaryId;
      summary.className='rv-line';
      summary.style.cssText='opacity:0.5;cursor:pointer;';
      summary.onclick=()=>toggleFold(startLine,endLine);
      summary.innerHTML=`<span class="rv-gutter"><span class="rv-fold-spacer"></span><span class="rv-ln" style="opacity:0.3">⋯</span></span><span class="rv-content" style="color:var(--text-muted);font-style:italic">  ⋯ ${count} lines folded</span>`;
      const startEl=document.getElementById('rl_'+startLine);
      if(startEl) startEl.after(summary);
    }
  }
}
function handleDiffInput(){
  const tA=document.getElementById('diffEditorA').value,tB=document.getElementById('diffEditorB').value;
  lastDiffTextA=tA;lastDiffTextB=tB;const de=document.getElementById('diffError'),dr=document.getElementById('diffResult');
  de.classList.remove('visible');
  if(!tA.trim()||!tB.trim()){dr.innerHTML=emptyDiff('⇋','Enter text in both panels to compare','Works with any text — JSON, XML, YAML, logs, code, config, etc.');document.getElementById('diffStats').style.display='none';lastDiffs=null;return;}
  // Pure text line diff — no format parsing
  const linesA=tA.split('\n'), linesB=tB.split('\n');
  lastDiffs=diffLines(linesA, linesB);
  renderDiffWithMode();
}
function renderDiffWithMode(){
  const dr=document.getElementById('diffResult');
  const ops=lastDiffs;
  if(currentDiffMode==='changes')dr.innerHTML=renderChangesOnly(ops);
  else if(currentDiffMode==='unified')dr.innerHTML=renderUnified(ops);
  else dr.innerHTML=renderSideBySide(ops);
}
function updateCounts(t){
  const chars=t.length;
  const lines=t?t.split('\n').length:0;
  document.getElementById('charCount').textContent=chars.toLocaleString()+' chars';
  document.getElementById('lineCount').textContent=lines+' '+(lines===1?'line':'lines');
}

// ═══ Actions ═══
function clearInput(){document.getElementById('inputEditor').value='';handleInput();}
function copyOutput(){if(!parsedData){showToast('Nothing to copy');return;}const t=convertedOutput||(parsedType==='xml'?objToXML(parsedData,0):JSON.stringify(parsedData,null,2));navigator.clipboard.writeText(t).then(()=>showToast('Copied'));}
function copyDiffResult(){
  const el=document.getElementById('diffResult');
  const text=el.innerText.trim();
  if(!text||!lastDiffs){showToast('Nothing to copy');return;}
  navigator.clipboard.writeText(text).then(()=>showToast('Diff copied')).catch(()=>{
    // Fallback for non-secure contexts
    const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);showToast('Diff copied');
  });
}
function downloadOutput(){if(!parsedData){showToast('Nothing to download');return;}const ext=convertedFormat||parsedType||'json';let c;if(convertedOutput)c=convertedOutput;else if(parsedType==='xml')c=objToXML(parsedData,0);else if(parsedType==='yaml')c=jsyaml.dump(parsedData,{indent:2});else c=JSON.stringify(parsedData,null,2);const b=new Blob([c],{type:'text/plain'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`parsed.${ext}`;a.click();URL.revokeObjectURL(u);showToast('Downloaded');}
function swapDiffInputs(){const a=document.getElementById('diffEditorA'),b=document.getElementById('diffEditorB');[a.value,b.value]=[b.value,a.value];handleDiffInput();showToast('Swapped');}
function toggleConvertMenu(){document.getElementById('convertMenu').classList.toggle('open');}
function closeConvertMenu(){document.getElementById('convertMenu').classList.remove('open');}
document.addEventListener('click',e=>{if(!e.target.closest('.convert-dropdown'))closeConvertMenu();});
function showToast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('visible');setTimeout(()=>t.classList.remove('visible'),2000);}

// ═══ File Upload ═══
function triggerUpload(targetId){uploadTarget=targetId;document.getElementById('fileInput').click();}
document.getElementById('fileInput').addEventListener('change',e=>{if(e.target.files.length&&uploadTarget){readFileInto(e.target.files[0],uploadTarget);e.target.value='';}});
function readFileInto(file,targetId){
  if(file.size>10*1024*1024){showToast('File too large (max 10MB)');return;}
  const reader=new FileReader();
  reader.onload=e=>{document.getElementById(targetId).value=e.target.result;showToast('Loaded: '+file.name);updateGutterFor(targetId);if(targetId==='inputEditor')handleInput();else handleDiffInput();};
  reader.onerror=()=>showToast('Error reading file');reader.readAsText(file);
}
function setupDragDrop(areaId,zoneId,targetId){
  const area=document.getElementById(areaId),zone=document.getElementById(zoneId);if(!area||!zone)return;
  ['dragenter','dragover'].forEach(ev=>{area.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();zone.classList.add('active');});});
  ['dragleave','drop'].forEach(ev=>{area.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();zone.classList.remove('active');});});
  area.addEventListener('drop',e=>{if(e.dataTransfer.files.length)readFileInto(e.dataTransfer.files[0],targetId);});
}

// ═══ Samples ═══
function updateGutterFor(taId){
  const map={'inputEditor':'inputGutter','diffEditorA':'diffAGutter','diffEditorB':'diffBGutter'};
  if(map[taId])updateGutter(taId,map[taId]);
}
function loadSample(){document.getElementById('inputEditor').value=JSON.stringify({company:"SafeParser",version:"1.0.0",features:[{name:"JSON Parser",status:"stable",usageCount:12450},{name:"XML Parser",status:"stable",usageCount:8920},{name:"YAML Parser",status:"beta",usageCount:3210}],settings:{theme:"dark",autoDetect:true,maxFileSize:null,supportedFormats:["json","xml","yaml"]}},null,2);updateGutterFor('inputEditor');handleInput();}
function loadDiffSample(){
  document.getElementById('diffEditorA').value=`# SafeParser Config v1.0
app_name: SafeParser
version: 1.0.0
features:
  - parser
  - tree-view
theme: dark
language: en
max_file_size: 10MB
debug: false`;
  document.getElementById('diffEditorB').value=`# SafeParser Config v2.0
app_name: SafeParser
version: 2.0.0
features:
  - parser
  - tree-view
  - diff
  - file-upload
theme: light
language: en
max_file_size: 25MB
debug: true
beta_features: enabled`;
  updateGutterFor('diffEditorA');updateGutterFor('diffEditorB');handleDiffInput();
}

// ═══ Resize ═══
(function(){const h=document.getElementById('resizeHandle'),ip=document.getElementById('inputPanel'),ct=document.querySelector('.parser-view');let sx,sw;h.addEventListener('mousedown',e=>{sx=e.clientX;sw=ip.getBoundingClientRect().width;h.classList.add('dragging');document.addEventListener('mousemove',mm);document.addEventListener('mouseup',mu);e.preventDefault();});function mm(e){const d=e.clientX-sx,cw=ct.getBoundingClientRect().width;ip.style.flex='none';ip.style.width=Math.max(200,Math.min(cw-200,sw+d))+'px';}function mu(){h.classList.remove('dragging');document.removeEventListener('mousemove',mm);document.removeEventListener('mouseup',mu);}})();

// ═══ Init ═══
document.getElementById('inputEditor').addEventListener('input',()=>{clearTimeout(debounceTimer);debounceTimer=setTimeout(handleInput,150);});
document.getElementById('diffEditorA').addEventListener('input',()=>{clearTimeout(debounceTimer);debounceTimer=setTimeout(handleDiffInput,150);});
document.getElementById('diffEditorB').addEventListener('input',()=>{clearTimeout(debounceTimer);debounceTimer=setTimeout(handleDiffInput,150);});
setupDragDrop('inputEditorArea','inputUploadZone','inputEditor');
setupDragDrop('diffEditorAArea','diffAUploadZone','diffEditorA');
setupDragDrop('diffEditorBArea','diffBUploadZone','diffEditorB');
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='f'){e.preventDefault();toggleSearch();}});

// ═══ Line Number Gutters ═══
function updateGutter(textareaId, gutterId) {
  const ta = document.getElementById(textareaId);
  const gutter = document.getElementById(gutterId);
  if (!ta || !gutter) return;
  const lines = ta.value.split('\n').length || 1;
  let h = '';
  for (let i = 1; i <= lines; i++) h += '<div>' + i + '</div>';
  gutter.innerHTML = h;
}
['inputEditor:inputGutter', 'diffEditorA:diffAGutter', 'diffEditorB:diffBGutter'].forEach(pair => {
  const [taId, gId] = pair.split(':');
  const ta = document.getElementById(taId);
  if (!ta) return;
  ta.addEventListener('input', () => updateGutter(taId, gId));
  ta.addEventListener('scroll', () => { const g = document.getElementById(gId); if(g) g.scrollTop = ta.scrollTop; });
  updateGutter(taId, gId);
});