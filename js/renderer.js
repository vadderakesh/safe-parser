/**
 * SafeParser — Renderer Module
 * Syntax highlighting, tree view, raw view with code folding, and format conversion
 */

// ═══ Raw Rendering (Tokenizer) ═══
function renderRaw(data, type) {
  if (type==='xml') return syntaxHighlightXML(objToXML(data, 0));
  return syntaxHighlightJSON(JSON.stringify(data, null, 2));
}
function syntaxHighlightJSON(json) {
  let r='', i=0; const len=json.length;
  while (i<len) {
    const c=json[i];
    if (c==='"') {
      let s='"'; i++;
      while(i<len&&json[i]!=='"'){if(json[i]==='\\'){s+=json[i]+(json[i+1]||'');i+=2;}else{s+=json[i];i++;}}
      s+='"';i++;
      const e=s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      let j=i; while(j<len&&(json[j]===' '||json[j]==='\t'))j++;
      r+=json[j]===':'?'<span style="color:var(--key-color)">'+e+'</span>':'<span style="color:var(--string-color)">'+e+'</span>';
    } else if(c==='-'||(c>='0'&&c<='9')){
      let n=''; while(i<len&&/[\d.eE+\-]/.test(json[i])){n+=json[i];i++;}
      r+='<span style="color:var(--number-color)">'+n+'</span>';
    } else if(json.substr(i,4)==='true'){r+='<span style="color:var(--bool-color)">true</span>';i+=4;}
    else if(json.substr(i,5)==='false'){r+='<span style="color:var(--bool-color)">false</span>';i+=5;}
    else if(json.substr(i,4)==='null'){r+='<span style="color:var(--null-color);font-style:italic">null</span>';i+=4;}
    else{r+=(c==='<'?'&lt;':c==='>'?'&gt;':c==='&'?'&amp;':c);i++;}
  }
  return r;
}
function objToXML(o, ind) {
  const p='  '.repeat(ind); let x=p+'<'+o._name;
  for(const[k,v]of Object.entries(o._attributes)) x+=` ${k}="${v}"`;
  if(!o._children.length&&!o._text) return x+' />\n';
  x+='>'; if(o._text&&!o._children.length) return x+o._text+'</'+o._name+'>\n';
  x+='\n'; for(const c of o._children) x+=objToXML(c,ind+1);
  if(o._text) x+=p+'  '+o._text+'\n'; x+=p+'</'+o._name+'>\n'; return x;
}
function syntaxHighlightXML(xml) {
  // Tokenize XML for safe highlighting without relying on span tags surviving
  let result = '';
  const lines = xml.split('\n');
  for (const line of lines) {
    let i = 0;
    while (i < line.length) {
      if (line[i] === '<') {
        // Read the full tag
        let tag = '<';
        i++;
        while (i < line.length && line[i] !== '>') { tag += line[i]; i++; }
        if (i < line.length) { tag += '>'; i++; }
        // Escape and colorize
        const escaped = tag.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
        result += '<b style="color:var(--tag-color);font-weight:normal">' + escaped + '</b>';
      } else {
        // Regular text content
        let text = '';
        while (i < line.length && line[i] !== '<') { text += line[i]; i++; }
        result += escapeHtml(text);
      }
    }
    result += '\n';
  }
  return result;
}

// ═══ Tree View ═══
const S={
  line:'min-height:22px;display:flex;align-items:center;padding:1px 4px;border-radius:3px;',
  key:'color:var(--key-color)',str:'color:var(--string-color)',num:'color:var(--number-color)',
  bool:'color:var(--bool-color)',nil:'color:var(--null-color);font-style:italic',
  bracket:'color:var(--text-muted)',
  arrow:'display:inline-block;width:16px;font-size:10px;color:var(--text-muted);cursor:pointer;user-select:none',
  count:'font-size:10px;color:var(--text-muted);margin-left:6px;background:var(--bg-tertiary);padding:0 6px;border-radius:10px',
  toggle:'cursor:pointer;user-select:none;display:inline-flex;align-items:center;padding:1px 0',
  tag:'color:var(--tag-color)',attrN:'color:var(--attr-color)',attrV:'color:var(--string-color)',text:'color:var(--text-primary)',
};
function renderTree(d,t){return t==='xml'?renderXMLTree(d):renderJSONTree(d,'',true);}
function renderJSONTree(d,key,root){
  if(d===null)return`<div style="${S.line}">${key?`<span style="${S.key}">"${escapeHtml(key)}"</span>: `:''}<span style="${S.nil}">null</span></div>`;
  if(typeof d!=='object'){const s=typeof d==='string'?S.str:typeof d==='number'?S.num:S.bool;const v=typeof d==='string'?`"${escapeHtml(d)}"`:String(d);return`<div style="${S.line}">${key?`<span style="${S.key}">"${escapeHtml(key)}"</span>: `:''}<span style="${s}">${v}</span></div>`;}
  const isA=Array.isArray(d),ents=isA?d.map((v,i)=>[i,v]):Object.entries(d),id='n_'+Math.random().toString(36).substr(2,9);
  let h=`<div style="padding-left:${root?0:20}px"><div style="${S.line}"><span style="${S.toggle}" onclick="toggleNode('${id}')"><span style="${S.arrow}" id="a_${id}">▼</span>`;
  if(key)h+=`<span style="${S.key}">"${escapeHtml(key)}"</span>: `;
  h+=`<span style="${S.bracket}">${isA?'[':'{'}</span><span style="${S.count}">${ents.length} ${isA?'items':'keys'}</span></span></div><div id="${id}">`;
  ents.forEach(([k,v])=>{h+=renderJSONTree(v,isA?null:k,false);});
  h+=`</div><div style="${S.line}"><span style="${S.bracket}">${isA?']':'}'}</span></div></div>`;return h;
}
function renderXMLTree(n){
  const id='n_'+Math.random().toString(36).substr(2,9),hasK=n._children.length>0;
  const attrs=Object.entries(n._attributes).map(([k,v])=>` <span style="${S.attrN}">${k}</span>=<span style="${S.attrV}">"${escapeHtml(v)}"</span>`).join('');
  let h='<div style="padding-left:20px">';
  if(hasK){h+=`<div style="${S.line}"><span style="${S.toggle}" onclick="toggleNode('${id}')"><span style="${S.arrow}" id="a_${id}">▼</span><span style="${S.tag}">&lt;${n._name}${attrs}&gt;</span><span style="${S.count}">${n._children.length} children</span></span></div><div id="${id}">`;if(n._text)h+=`<div style="${S.line};padding-left:20px"><span style="${S.text}">${escapeHtml(n._text)}</span></div>`;n._children.forEach(c=>{h+=renderXMLTree(c);});h+=`</div><div style="${S.line}"><span style="${S.tag}">&lt;/${n._name}&gt;</span></div>`;}
  else{h+=`<div style="${S.line}">`;if(n._text)h+=`<span style="${S.tag}">&lt;${n._name}${attrs}&gt;</span><span style="${S.text}">${escapeHtml(n._text)}</span><span style="${S.tag}">&lt;/${n._name}&gt;</span>`;else h+=`<span style="${S.tag}">&lt;${n._name}${attrs} /&gt;</span>`;h+='</div>';}
  h+='</div>';return h;
}
function toggleNode(id){const e=document.getElementById(id),a=document.getElementById('a_'+id);const h=e.style.display==='none';e.style.display=h?'':'none';a.style.transform=h?'':'rotate(-90deg)';}

// ═══ Conversion ═══
function plainObjToXMLString(o,name,ind){
  const p='  '.repeat(ind);
  if(typeof o!=='object'||o===null)return`${p}<${name}>${escapeHtml(String(o))}</${name}>\n`;
  let x=`${p}<${name}>\n`;
  for(const[k,v]of Object.entries(o)){if(Array.isArray(v))v.forEach(i=>{x+=plainObjToXMLString(i,k,ind+1);});else x+=plainObjToXMLString(v,k,ind+1);}
  return x+`${p}</${name}>\n`;
}
function convertTo(fmt){
  closeConvertMenu();if(!parsedData){showToast('Nothing to convert');return;}
  try{
    let d=parsedType==='xml'?xmlObjToPlain(parsedData):parsedData,out;
    if(fmt==='json')out=JSON.stringify(d,null,2);else if(fmt==='yaml')out=jsyaml.dump(d,{indent:2,lineWidth:-1});else out=plainObjToXMLString(d,'root',0);
    const el=document.getElementById('outputContent');
    el.innerHTML='<pre style="margin:0;white-space:pre-wrap;word-break:break-word;">'+out.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</pre>';
    currentView='raw';document.getElementById('viewTreeBtn').classList.remove('active');document.getElementById('viewRawBtn').classList.add('active');
    convertedOutput=out;convertedFormat=fmt;showToast('Converted to '+fmt.toUpperCase());
  }catch(e){showToast('Conversion error: '+e.message);}
}

