/**
 * SafeParser — Diff Module
 * Line-level LCS diff engine and three view renderers (Changes Only, Unified, Side-by-Side)
 */

// ═══ Diff Engine ═══
function computeDiff(a,b,path){
  path=path||'';const diffs=[];
  if(typeof a!==typeof b||Array.isArray(a)!==Array.isArray(b)){diffs.push({type:'changed',path:path||'(root)',oldVal:a,newVal:b});return diffs;}
  if(typeof a!=='object'||a===null||b===null){if(a!==b)diffs.push({type:'changed',path:path||'(root)',oldVal:a,newVal:b});return diffs;}
  if(Array.isArray(a)){const m=Math.max(a.length,b.length);for(let i=0;i<m;i++){const p=path?`${path}[${i}]`:`[${i}]`;if(i>=a.length)diffs.push({type:'added',path:p,newVal:b[i]});else if(i>=b.length)diffs.push({type:'removed',path:p,oldVal:a[i]});else diffs.push(...computeDiff(a[i],b[i],p));}return diffs;}
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const k of keys){const p=path?`${path}.${k}`:k;if(!(k in a))diffs.push({type:'added',path:p,newVal:b[k]});else if(!(k in b))diffs.push({type:'removed',path:p,oldVal:a[k]});else diffs.push(...computeDiff(a[k],b[k],p));}
  return diffs;
}
function fV(v){if(v===null)return'<span style="color:var(--null-color);font-style:italic">null</span>';if(typeof v==='object')return escapeHtml(JSON.stringify(v,null,2));if(typeof v==='string')return'<span style="color:var(--string-color)">"'+escapeHtml(v)+'"</span>';if(typeof v==='number')return'<span style="color:var(--number-color)">'+v+'</span>';if(typeof v==='boolean')return'<span style="color:var(--bool-color)">'+v+'</span>';return escapeHtml(String(v));}

// Line-level LCS diff
function diffLines(a,b){
  const n=a.length,m=b.length,dp=Array(n+1).fill(null).map(()=>Array(m+1).fill(0));
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);
  const ops=[];let i=n,j=m;
  while(i>0||j>0){if(i>0&&j>0&&a[i-1]===b[j-1]){ops.unshift({type:'equal',line:a[i-1]});i--;j--;}else if(j>0&&(i===0||dp[i][j-1]>=dp[i-1][j])){ops.unshift({type:'add',line:b[j-1]});j--;}else{ops.unshift({type:'remove',line:a[i-1]});i--;}}
  return ops;
}

function renderDiffStats(diffs){
  const a=diffs.filter(d=>d.type==='added').length,r=diffs.filter(d=>d.type==='removed').length,c=diffs.filter(d=>d.type==='changed').length;
  const el=document.getElementById('diffStats');el.style.display='flex';const dot='display:inline-block;width:8px;height:8px;border-radius:50%;';
  el.innerHTML=`<div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--green)"></span>${a} added</div><div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--red)"></span>${r} removed</div><div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--yellow)"></span>${c} changed</div><div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--text-muted)"></span>${diffs.length} total</div>`;
}
function emptyDiff(i,t,h){return`<div class="empty-state"><div class="empty-icon">${i}</div><div class="empty-text">${t}</div><div class="empty-hint">${h}</div></div>`;}

// ── Diff Stats (from line ops) ──
function renderLineDiffStats(ops){
  const added=ops.filter(o=>o.type==='add').length;
  const removed=ops.filter(o=>o.type==='remove').length;
  const unchanged=ops.filter(o=>o.type==='equal').length;
  const el=document.getElementById('diffStats');el.style.display='flex';
  const dot='display:inline-block;width:8px;height:8px;border-radius:50%;';
  el.innerHTML=`<div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--green)"></span>${added} added</div><div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--red)"></span>${removed} removed</div><div style="display:flex;align-items:center;gap:6px"><span style="${dot}background:var(--text-muted)"></span>${unchanged} unchanged</div>`;
}

// ── View A: Changes Only (shows only added/removed lines, grouped) ──
function renderChangesOnly(ops){
  const added=ops.filter(o=>o.type==='add');
  const removed=ops.filter(o=>o.type==='remove');
  if(!added.length&&!removed.length) return emptyDiff('✓','No differences found','Both inputs are identical');
  renderLineDiffStats(ops);
  let h='';
  if(removed.length){
    h+=`<div class="dl-sep">Removed Lines (${removed.length})</div>`;
    removed.forEach((d,i)=>{h+=`<div class="dl dl-rem"><span class="dl-pfx dl-pfx-rem">−</span>${escapeHtml(d.line)}</div>`;});
  }
  if(added.length){
    h+=`<div class="dl-sep">Added Lines (${added.length})</div>`;
    added.forEach((d,i)=>{h+=`<div class="dl dl-add"><span class="dl-pfx dl-pfx-add">+</span>${escapeHtml(d.line)}</div>`;});
  }
  return h;
}

// ── View B: Unified (full content with red/green lines and dual line numbers) ──
function renderUnified(ops){
  const added=ops.filter(o=>o.type==='add').length;
  const removed=ops.filter(o=>o.type==='remove').length;
  if(!added&&!removed) return emptyDiff('✓','No differences found','Both inputs are identical');
  renderLineDiffStats(ops);
  const totalA=ops.filter(o=>o.type==='equal'||o.type==='remove').length;
  const totalB=ops.filter(o=>o.type==='equal'||o.type==='add').length;
  let h=`<div class="u-hdr" style="display:flex;gap:16px"><span>--- Original (A) · ${totalA} lines</span><span>+++ Modified (B) · ${totalB} lines</span></div>`;
  let nA=1,nB=1;
  ops.forEach(op=>{const e=escapeHtml(op.line);
    if(op.type==='equal'){h+=`<div class="u-line"><span class="u-ln">${nA}</span><span class="u-ln">${nB}</span><span class="u-content">  ${e}</span></div>`;nA++;nB++;}
    else if(op.type==='remove'){h+=`<div class="u-line u-rem"><span class="u-ln">${nA}</span><span class="u-ln" style="opacity:0.3">·</span><span class="u-content" style="font-weight:500">- ${e}</span></div>`;nA++;}
    else{h+=`<div class="u-line u-add"><span class="u-ln" style="opacity:0.3">·</span><span class="u-ln">${nB}</span><span class="u-content" style="font-weight:500">+ ${e}</span></div>`;nB++;}
  });
  return h;
}

// ── View C: Side-by-Side ──
function renderSideBySide(ops){
  const added=ops.filter(o=>o.type==='add').length;
  const removed=ops.filter(o=>o.type==='remove').length;
  if(!added&&!removed) return emptyDiff('✓','No differences found','Both inputs are identical');
  renderLineDiffStats(ops);
  const rows=[];
  let i=0;
  while(i<ops.length){const op=ops[i];
    if(op.type==='equal'){rows.push({l:{line:op.line,t:'ctx'},r:{line:op.line,t:'ctx'}});i++;}
    else if(op.type==='remove'&&i+1<ops.length&&ops[i+1].type==='add'){rows.push({l:{line:op.line,t:'chg'},r:{line:ops[i+1].line,t:'chg'}});i+=2;}
    else if(op.type==='remove'){rows.push({l:{line:op.line,t:'rem'},r:{line:'',t:'empty'}});i++;}
    else{rows.push({l:{line:'',t:'empty'},r:{line:op.line,t:'add'}});i++;}
  }
  let nL=1,nR=1,leftH='<div class="sbs-label">Original (A)</div>',rightH='<div class="sbs-label">Modified (B)</div>';
  rows.forEach(r=>{
    const lnL=r.l.t!=='empty'?nL++:'',lnR=r.r.t!=='empty'?nR++:'';
    const cL=r.l.t==='rem'?'sbs-rem':r.l.t==='chg'?'sbs-chg':r.l.t==='empty'?'sbs-empty':'';
    const cR=r.r.t==='add'?'sbs-add':r.r.t==='chg'?'sbs-chg':r.r.t==='empty'?'sbs-empty':'';
    leftH+=`<div class="sbs-line ${cL}"><span class="sbs-ln">${lnL}</span><span class="sbs-ct">${escapeHtml(r.l.line)}</span></div>`;
    rightH+=`<div class="sbs-line ${cR}"><span class="sbs-ln">${lnR}</span><span class="sbs-ct">${escapeHtml(r.r.line)}</span></div>`;
  });
  return`<div class="sbs"><div class="sbs-half">${leftH}</div><div class="sbs-half">${rightH}</div></div>`;
}

