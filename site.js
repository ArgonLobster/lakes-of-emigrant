{
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg', still=matchMedia('(prefers-reduced-motion:reduce)');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n in e&&n!=='list'?e[n]=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
const s=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);p&&p.append(e);return e};
const num=n=>n.toLocaleString('en-US'), ac=n=>n>=10?num(Math.round(n)):String(n);
const by=new Map([...LAKES,...SMALL].map(l=>[l.id,l])), named=new Set(LAKES.map(l=>l.id));
const list=ids=>ids.map(i=>by.get(i).name.replace(/ Lakes?$/,'')).sort().join(', ').replace(/, ([^,]*)$/,' and $1 lakes');
let hosted=false,ponds=false,all=false,cur=null, docs=new Map(), db=null, assets=null, storage='wait';

/* ---------- map ---------- */
const map=$('map'), box=$('mapbox'); let W=1,H=1,v={x:GEO.w/2,y:GEO.h/2,k:.5}, raf=0;
const relief=s('image',{width:GEO.w,height:GEO.h,preserveAspectRatio:'none'},map);
const theme=()=>{const t=document.documentElement.dataset.theme,d=t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches;relief.setAttribute('href',d?'relief-dark.jpg':'relief-light.jpg')};
theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
const themeWatch=new MutationObserver(theme);themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
s('path',{class:'veil','fill-rule':'evenodd',d:`M0 0H${GEO.w}V${GEO.h}H0Z${GEO.boundary}`},map);
s('path',{class:'stream',d:GEO.streams},map);s('path',{class:'out',d:GEO.waters},map);s('path',{class:'trail',d:GEO.trails},map);s('path',{class:'edge',d:GEO.boundary},map);
const link=new Map();
for(const l of [...SMALL,...LAKES]){const a=s('a',{href:'#'+l.id,tabindex:-1,'aria-label':title(l)},map);s('path',{class:'hit',d:l.d},a);s('path',{class:'w',d:l.d},a);a.dataset.id=l.id;if(!named.has(l.id))a.classList.add('pond');link.set(l.id,a)}
const top=s('g',{class:'shape'},map);
const marks=[],labels=[];
for(const [n,x,y] of GEO.heads){marks.push([s('path',{class:'head',d:'M0-7L7 6H-7Z'},top),x,y]);labels.push({n:n+' trailhead',x,y,p:900,min:0,dy:-12})}
const low=l=>l.d.split(/[MLZ]+/).filter(Boolean).map(p=>p.split(' ').map(Number)).reduce((a,b)=>b[1]>a[1]?b:a);
for(const l of LAKES)labels.push({n:l.name,x:low(l)[0],y:low(l)[1],p:l.acres,min:l.acres>40?0:l.acres>14?1:l.acres>5?1.6:2.2,dy:15,id:l.id});
for(const [n,x,y] of GEO.near)labels.push({n,x,y,p:30,min:.9,dy:18,minor:1});
for(const [n,x,y,e] of GEO.peaks)labels.push({n:n+' '+num(e)+' ft',x,y,p:20,min:1,dy:4,minor:1});
labels.sort((a,b)=>b.p-a.p);for(const l of labels){l.e=s('text',{'text-anchor':'middle',class:l.minor?'minor':''},top);l.e.textContent=l.n}
const dots=s('g',{class:'shape'},map);
function title(l){return named.has(l.id)||l.name!=='Unnamed lake'?l.name:`${l.name}, ${l.where}`}
/* simple map for the home page: outline, creeks and one dot per lake */
const sketch=$('sketch'),spots=new Map(),SK=[80,80,1140,1280];sketch.setAttribute('viewBox',SK.join(' '));
s('path',{d:GEO.outline},s('clipPath',{id:'inside'},sketch));s('path',{class:'creek',d:GEO.creeks,'clip-path':'url(#inside)'},sketch);s('path',{class:'line',d:GEO.outline},sketch);
for(const[n,x,y,a]of GEO.creekNames)s('text',{x,y,'text-anchor':'middle',transform:`rotate(${a} ${x} ${y})`},sketch).textContent=n;
for(const l of LAKES){const a=s('a',{href:'#'+l.id,tabindex:-1,'aria-label':title(l)},sketch);s('circle',{cx:l.x,cy:l.y},a);spots.set(l.id,a)}
// Marks the lake whose page is open, named or not.
const here=s('g',{class:'here'},sketch);
function mark(l){here.replaceChildren();if(!l)return;const f=(l.x-SK[0])/SK[2],end=f>.6,mid=f>=.4&&!end;s('circle',{class:'ring',cx:l.x,cy:l.y},here);s('circle',{class:todo(l.id)?'todo':'',cx:l.x,cy:l.y},here);
  s('text',{x:l.x,y:l.y,'text-anchor':mid?'middle':end?'end':'start'},here).textContent=l.name}
const unit=()=>1/Math.min((sketch.clientWidth||1)/SK[2],(sketch.clientHeight||1)/SK[3]);
const spot=e=>{const m=sketch.getScreenCTM();if(!m)return null;const x=(e.clientX-m.e)/m.a,y=(e.clientY-m.f)/m.d;let i=null,d=22*unit();for(const l of cur&&!named.has(cur.id)?[...LAKES,cur]:LAKES){const q=Math.hypot(l.x-x,l.y-y);if(q<d){d=q;i=l.id}}return i};
let lit=null;const light=i=>{if(i===lit)return;spots.get(lit)?.classList.remove('hot');lit=i;const a=spots.get(i);if(a)a.classList.add('hot')};
// Clicking the open lake again goes home. Not on a double click, and not while something is being edited.
const openLake=(i,e)=>{if(i!==cur?.id)location.hash=i;else if(e.detail<2&&!form&&!rform)location.hash='home'};
sketch.addEventListener('click',e=>{e.preventDefault();const i=spot(e);if(i)openLake(i,e)});
sketch.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const i=spot(e),t=$('tip');light(i);sketch.style.cursor=i?'pointer':'';t.hidden=!i||i===cur?.id;if(!t.hidden){t.textContent=title(by.get(i));const r=box.getBoundingClientRect(),x=e.clientX-r.left;t.style.left=Math.max(4,Math.min(x+14,W-t.offsetWidth-4))+'px';t.style.top=e.clientY-r.top+16+'px'}});
sketch.addEventListener('pointerleave',()=>{light(null);$('tip').hidden=true});
const mode=on=>{box.classList.toggle('detail',on);for(const b of $('mode').children)b.setAttribute('aria-pressed',!!b.dataset.v===on);if(sketch.clientWidth)sketch.style.setProperty('--u',unit()+'px')};
for(const b of $('mode').children)b.onclick=()=>{const on=!!b.dataset.v;mode(on);$('tip').hidden=true;fly(cur?around(cur):whole());try{localStorage.setItem('usgs',on?'1':'')}catch{}};
try{mode(!!localStorage.getItem('usgs'))}catch{}
const minK=()=>Math.max(W/GEO.w,H/GEO.h), maxK=14;
function clamp(q){q.k=Math.min(maxK,Math.max(minK(),q.k));const a=W/2/q.k,b=H/2/q.k;q.x=Math.min(GEO.w-a,Math.max(a,q.x));q.y=Math.min(GEO.h-b,Math.max(b,q.y));return q}
function draw(){clamp(v);const w=W/v.k,h=H/v.k,x0=v.x-w/2,y0=v.y-h/2;map.setAttribute('viewBox',`${x0} ${y0} ${w} ${h}`);
  map.classList.toggle('zoomed',v.k>minK()*1.05);
  const used=[],fs=W<500?13:14.5;for(const l of labels){const X=(l.x-x0)*v.k,Y=(l.y-y0)*v.k+l.dy,hw=l.n.length*fs*.29,on=l.id&&l.id===cur?.id;
    const r=[X-hw,Y-fs,X+hw,Y+4],ok=(on||v.k>=l.min)&&r[0]>2&&r[2]<W-2&&r[1]>0&&r[3]<H&&(on||!used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]));
    l.e.style.display=ok?'':'none';if(ok){used.push(r);l.e.setAttribute('x',l.x);l.e.setAttribute('y',l.y+l.dy/v.k);l.e.setAttribute('font-size',fs/v.k);l.e.setAttribute('stroke-width',3.5/v.k)}}
  for(const [e,x,y] of marks)e.setAttribute('transform',`translate(${x} ${y})scale(${1/v.k})`);
  for(const c of dots.children){c.setAttribute('r',6/v.k);c.setAttribute('stroke-width',2/v.k)}}
function fly(to){cancelAnimationFrame(raf);to=clamp({...to});if(still.matches||document.hidden){v=to;return draw()}
  const a={...v},t0=performance.now(),D=700;const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/D)),e=p*p*(3-2*p);v={k:a.k*(to.k/a.k)**e,x:a.x+(to.x-a.x)*e,y:a.y+(to.y-a.y)*e};draw();if(p<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
const whole=()=>({x:GEO.w/2,y:GEO.h/2,k:0});
const around=l=>{const[x,y,w,h]=l.box;return{x:x+w/2,y:y+h/2,k:Math.min(9,.5*Math.min(W/Math.max(w,1),H/Math.max(h,1)))}};
const sizeWatch=new ResizeObserver(()=>{W=box.clientWidth||1;H=box.clientHeight||1;if(sketch.clientWidth)sketch.style.setProperty('--u',unit()+'px');cancelAnimationFrame(raf);v=cur?around(cur):whole();draw()});sizeWatch.observe(box);
const zoom=(f,px=W/2,py=H/2)=>{const x=v.x+(px-W/2)/v.k,y=v.y+(py-H/2)/v.k,k=Math.min(maxK,Math.max(minK(),v.k*f));return{k,x:x-(px-W/2)/k,y:y-(py-H/2)/k}};
$('zin').onclick=()=>fly(zoom(1.8));$('zout').onclick=()=>fly(zoom(1/1.8));$('zall').onclick=()=>fly(whole());
const ptr=new Map();let moved=0,gap=0;
map.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;gap=0;cancelAnimationFrame(raf)});
addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
  if(ptr.size===1){moved+=Math.hypot(dx,dy);if(moved<6)return void ptr.set(e.pointerId,[e.clientX,e.clientY]);map.classList.add('drag');v.x-=dx/v.k;v.y-=dy/v.k}
  ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){moved=99;const[a,b]=[...ptr.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]),r=box.getBoundingClientRect();if(gap)v=zoom(g/gap,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);gap=g}
  draw()});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{ptr.delete(e.pointerId);gap=0;map.classList.remove('drag')});
map.addEventListener('dragstart',e=>e.preventDefault());
map.addEventListener('click',e=>{if(moved>=6)return e.preventDefault();const a=e.target.closest('a');if(!a)return;e.preventDefault();openLake(e.target.classList.contains('w')?a.dataset.id:nearest(e)||a.dataset.id,e)});
function nearest(e){const r=box.getBoundingClientRect(),x=v.x+(e.clientX-r.left-W/2)/v.k,y=v.y+(e.clientY-r.top-H/2)/v.k;let m=9e9,i;for(const l of by.values()){if(!ponds&&!named.has(l.id))continue;const[a,b,w,h]=l.box,d=Math.hypot(Math.max(a-x,0,x-a-w),Math.max(b-y,0,y-b-h))+l.acres*1e-5;if(d<m){m=d;i=l.id}}return i}
map.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=box.getBoundingClientRect();v=zoom(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top);draw()},{passive:false});
map.addEventListener('pointermove',e=>{const a=e.pointerType==='mouse'&&!ptr.size&&e.target.closest('a'),t=$('tip');t.hidden=!a||a.dataset.id===cur?.id;if(!t.hidden){t.textContent=title(by.get(a.dataset.id));const r=box.getBoundingClientRect(),x=e.clientX-r.left;t.style.left=Math.max(4,Math.min(x+14,W-t.offsetWidth-4))+'px';t.style.top=e.clientY-r.top+16+'px'}});
map.addEventListener('pointerleave',()=>$('tip').hidden=true);

/* ---------- panel ---------- */
const panel=$('panel');
const fact=(k,x)=>`<div><dt>${k}</dt><dd>${x}</dd></div>`;
const rank=(l,f)=>LAKES.filter(o=>o[f]>l[f]).length+1, ord=n=>n===1?'':n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')+' ';
const span=l=>[...LAKES].sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y)).filter(o=>o.id!==l.id).slice(0,4);
const has=id=>!!docs.get(id)?.photos?.length, todo=id=>storage==='on'&&!has(id), best=(f,s)=>[...LAKES].sort((a,b)=>s*(a[f]-b[f]))[0], AZ=[...LAKES].sort((a,b)=>a.name.localeCompare(b.name));
const go=(l,t)=>`<a href="#${l.id}">${esc(t||l.name)}</a>`;
// A lake's own shoreline as a small picture beside its name.
const icon=l=>{const[x,y,w,h]=l.box,m=Math.max(w,h)*1.08;return`<svg class="icon" viewBox="${x+w/2-m/2} ${y+h/2-m/2} ${m} ${m}" aria-hidden="true"><path d="${l.d}"/></svg>`};
function home(){const hi=best('elev',-1),lo=best('elev',1);
  $('stage').className='';panel.innerHTML=`<h1>The <b>${LAKES.length}</b> named lakes of Emigrant Wilderness</h1><p>A project to visit and photograph every named lake in the wilderness just north of Yosemite. Pick a dot on the map to open its lake.</p>
  <dl class="stats"><div class="jump got"><dt><a href="#lakes" data-s="done">Photographed</a></dt><dd id="done">–</dd></div><div class="jump left"><dt><a href="#lakes" data-s="todo">To Photograph</a></dt><dd id="todo">–</dd></div>${fact('Highest Lake: '+go(hi),num(hi.elev)+' ft')}${fact('Lowest Lake: '+go(lo),num(lo.elev)+' ft')}${fact('Off-Trail Lakes',LAKES.filter(l=>l.trail>=.1).length)}</dl>
  <div id="latest" hidden></div><div><h3>Lakes by Area</h3><ul id="areas">${Object.entries(REGIONS).map(([k,n])=>`<li><a href="#lakes" data-r="${k}"><span class="name">${n}${icon(LAKES.filter(l=>l.region===k).reduce((a,b)=>b.acres>a.acres?b:a))}</span><span>${LAKES.filter(l=>l.region===k).length}</span></a></li>`).join('')}</ul></div>`;
  for(const a of panel.querySelectorAll('[data-r],[data-s]'))a.onclick=e=>{e.preventDefault();$('reg').value=a.dataset.r||'';$('q').value='';$('state').value=a.dataset.s||'';grid();$('lakes').scrollIntoView()};latest()}
function latest(){const b=$('latest');if(!b)return;if(storage==='on'){const n=LAKES.filter(l=>has(l.id)).length;$('done').textContent=n;$('todo').textContent=LAKES.length-n}const d=[...docs].filter(([i,x])=>by.has(i)&&full(x)).sort((a,b)=>String(b[1].visited||'').localeCompare(String(a[1].visited||''))).slice(0,6);
  b.hidden=!d.length;b.replaceChildren(el('h2',{textContent:'Lakes with Field Notes'}),...d.map(([i,x])=>el('a',{href:'#'+i},el('strong',{className:'name',innerHTML:esc(title(by.get(i)))+icon(by.get(i))}),' ',el('span',{textContent:day(x.visited)}))))}
const full=x=>!!(x&&(x.text||x.visited||x.photos?.length));
const day=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d);return m?new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):''};
const step=(l,d)=>AZ[(AZ.indexOf(l)+d+AZ.length)%AZ.length];
function lakePage(l){const n=named.has(l.id),bits=[];
  const dam=!DAMS[l.id]?'':(l.id==='y-meadow-lake'?'A 25-foot dam flooded a meadow and its stream to make this lake.':DAMS[l.id]==='flow'?(l.id==='buck-lakes'?'An old dam on the lower lake raised it to feed the stream below in late summer.':'An old dam raised this natural lake to feed the stream below in late summer.'):'An old dam holds this natural lake about 3 feet higher.');
  if(ONE_NIGHT.includes(l.id))bits.push('One-night camping limit.');if(NO_STOCK.includes(l.id))bits.push('No holding stock within a quarter mile.');
  if(l.id==='emigrant-lake')bits.push('No campfires near the lake.');else if(l.elev>=9050)bits.push('No campfires: the lake is above 9,000 feet.');else if(l.elev>8950)bits.push('Close to the 9,000-foot campfire limit, so check before lighting one.');
  $('stage').className='lake';const tr=l.trail<.06?'On a mapped trail':l.trail<.1?'Under 0.1 mi':l.trail.toFixed(1)+' mi';
  panel.innerHTML=`<div class="row"><a class="btn" href="#home">Whole map</a>${n?`<a class="btn" href="#${step(l,-1).id}" aria-label="Previous lake, ${esc(step(l,-1).name)}">Previous</a><a class="btn" href="#${step(l,1).id}" aria-label="Next lake, ${esc(step(l,1).name)}">Next</a>`:''}</div><div class="title"><div><h1>${esc(l.name)}</h1><p>${esc(n?REGIONS[l.region]:l.where)}</p></div>
  <dl class="size">${fact('Elevation',num(l.elev)+' ft')}${fact('Size',ac(l.acres)+(l.acres===1?' acre':' acres'))}${n?fact(l.parts>1?'Longest lake':'Length',l.long>=5280?(l.long/5280).toFixed(1)+' mi':num(l.long)+' ft'):''}</dl></div>
  <section id="journal" aria-label="Your notes and photos"></section>
  ${HAZARDS[l.id]?`<p class="warn">${esc(HAZARDS[l.id])}</p>`:''}
  <section id="reports" aria-label="From trip reports"></section>
  ${dam?`<section id="dam" aria-label="The dam"><h3>The Dam</h3><p>${dam}</p><div id="damphotos"></div></section>`:''}
  <h3>Lake Details</h3>
  ${bits.filter(Boolean).map(t=>`<p>${t}</p>`).join('')}
  <dl class="facts minor">${n?fact('Among named lakes',`${ord(rank(l,'acres'))}largest`)+fact('Shoreline',l.shore+' mi')+fact('Closest trailhead',`${l.th}, ${l.thmi} mi in a straight line`):''}${fact('Closest mapped trail',tr)}${fact('Coordinates',`${l.lat}, ${l.lon}`)}${n?fact('USGS map',esc(l.quad)):''}</dl>
  <div><h3>Nearby</h3><p class="chips">${span(l).map(o=>`<a href="#${o.id}">${esc(o.name)}</a>`).join('')}</p></div>`;
  journal(true)}

/* ---------- notes and photos ---------- */
let form=null,rform=null,busy=false,queue=Promise.resolve();
const say=t=>{const m=$('msg');if(m)m.textContent=t};
const shown=x=>JSON.stringify([x?.visited||'',x?.text||'',x?.photos||[]]);
let last='';
function journal(force){const j=$('journal');if(!j||!cur)return;reports();damPhotos();const x=docs.get(cur.id),key=storage+!!assets+cur.id+shown(x);
  if(!force&&(form||key===last))return;last=key;if(force&&form?.id!==cur.id)form=null;
  const own=!!(assets&&db),pics=pictures(x?.photos),k=[el('h2',{textContent:'Notes and Photos'})];
  if(form)k.push(editor());
  else{if(x?.visited)k.push(el('p',{textContent:'Visited '+day(x.visited)}));if(x?.text)k.push(el('p',{className:'entry',textContent:x.text}));
    if(!x?.text&&!x?.visited&&!pics.length)k.push(el('p',{textContent:storage==='wait'?'Loading notes…':storage==='off'?hosted?'Notes and photos could not be loaded. Try refreshing the page.':'Notes and photos can’t be loaded in this view. Open the site on claude.ai while signed in.':assets?'Nothing here yet. Add what you find at the lake.':'Nothing here yet.'}));}
  if(pics.length)k.splice(1,0,el('div',{className:'photos'},...pics.map(p=>{const f=el('figure',{className:p.hidden?'off':''},el('img',{src:src(p),alt:p.caption||'Photo of '+cur.name,loading:'lazy'}));
    if(form){const i=el('input',{id:'cap-'+p.id,type:'text',value:form.caps[p.id]??p.caption??'',maxLength:200});i.oninput=()=>form.caps[p.id]=i.value;f.append(el('label',{},'Caption',i))}
    else if(p.caption)f.append(el('figcaption',{textContent:p.caption}));
    if(own)f.append(controls(p,cur.id,'photos',lakeDone));return f})));
  if(assets&&db&&!form){const e=el('button',{type:'button',id:'edit',textContent:x?.text||x?.visited?'Edit notes':'Write notes',className:'main'});e.onclick=()=>{form={id:cur.id,visited:x?.visited||'',text:x?.text||'',caps:{}};journal(true);$('text').focus()};
    const f=el('input',{type:'file',id:'pics',accept:'image/*',multiple:true});f.onchange=()=>addPhotos([...f.files],cur.id,'photos',lakeDone);k.push(el('div',{className:'row'},e,el('label',{className:'btn'},'Add photos',f)))}
  k.push(el('p',{id:'msg',role:'status'}));j.replaceChildren(...k)}
function editor(){const d=el('input',{id:'visited',type:'date',value:form.visited}),t=el('textarea',{id:'text',value:form.text,maxLength:20000});
  d.oninput=()=>form.visited=d.value;t.oninput=()=>form.text=t.value;
  const ok=el('button',{className:'main',textContent:'Save notes'}),no=el('button',{type:'button',textContent:'Cancel'}),f=el('form',{},el('label',{},'Date visited',d),el('label',{},'Notes',t),el('div',{className:'row'},ok,no));
  no.onclick=()=>{form=null;journal(true)};
  f.onsubmit=async e=>{e.preventDefault();ok.disabled=true;say('Saving…');const w=form;try{await save(w.id,x=>({visited:w.visited,text:w.text.trim(),photos:(x.photos||[]).map(p=>p.id in w.caps?{...p,caption:w.caps[p.id].trim()}:p)}));if(form===w)form=null;journal(true);say('Saved.')}catch(err){ok.disabled=false;say('Not saved: '+(err?.message||'no connection')+'. Your text is still here, so try again.')}};
  return f}
// Trip report notes start as the text in notes.js. An edit is saved with the lake as `reports` and shown instead.
const original=id=>(NOTES[id]||[]).join('\n\n'), reportText=id=>docs.get(id)?.reports??original(id);
let lastReports='';
function reports(force){const b=$('reports');if(!b||!cur)return;const id=cur.id,text=reportText(id),can=!!(assets&&db&&storage==='on'),key=JSON.stringify([id,text,can]);
  if(rform&&rform.id!==id)rform=null;
  if(!force&&b.firstChild&&(rform?b.querySelector('form'):key===lastReports))return;lastReports=key;
  if(!NOTES[id]&&!text&&!rform){b.replaceChildren();return}
  const h=el('h3',{textContent:'From Trip Reports'}),msg=el('p',{role:'status'});
  if(!rform||!can){const k=text.split(/\n\s*\n/).filter(t=>t.trim()).map(t=>el('p',{className:'entry',textContent:t.trim()}));
    if(!k.length&&!can){b.replaceChildren();return}
    if(can){const e=el('button',{type:'button',id:'editreports',textContent:'Edit trip reports'});e.onclick=()=>{rform={id,text};reports(true);$('reporttext').focus()};k.push(el('div',{className:'row'},e))}
    b.replaceChildren(h,...k,msg);return}
  const w=rform,t=el('textarea',{id:'reporttext',value:w.text,maxLength:20000}),ok=el('button',{className:'main',textContent:'Save trip reports'}),no=el('button',{type:'button',textContent:'Cancel'}),row=el('div',{className:'row'},ok,no);
  t.oninput=()=>w.text=t.value;no.onclick=()=>{rform=null;reports(true)};
  const store=async v=>{for(const x of row.children)x.disabled=true;msg.textContent='Saving…';try{await save(id,()=>({reports:v}));if(rform===w)rform=null;if(cur?.id===id){reports(true);const m=$('reports').querySelector('[role=status]');if(m)m.textContent='Saved.'}}
    catch(e){for(const x of row.children)x.disabled=false;msg.textContent='Not saved: '+(e?.message||'no connection')+'. Your text is still here, so try again.'}};
  if(docs.get(id)?.reports!=null&&NOTES[id]){const u=el('button',{type:'button',textContent:'Restore original'});u.onclick=()=>{if(u.dataset.sure!=='1'){u.dataset.sure='1';u.textContent='Discard your edits?';return}store(null)};row.append(u)}
  const f=el('form',{},el('label',{},'Trip report notes',t),row);f.onsubmit=e=>{e.preventDefault();store(w.text.trim())};b.replaceChildren(h,f,msg)}
// One write at a time. Always starts from what is stored now, so a photo added elsewhere is kept.
function save(id,change){const job=queue.then(async()=>{const ref=db.doc('lakes/'+id),n=await ref.get(),x=n.exists?n.data():{};if(!n.exists&&n.metadata?.fromCache)throw Error('the site is offline');
  const p=change(x);if(n.exists)await ref.update(p);else await ref.set({visited:'',text:'',photos:[],...p});docs.set(id,{...x,...p});dotsDraw()});queue=job.catch(()=>{});return job}
// Shrinks to 2400px and re-encodes, which also drops the photo's hidden GPS data.
async function shrink(f){let b;try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw Error(`${f.name} can’t be read here. Try a JPEG or PNG`)}
  const r=Math.min(1,2400/Math.max(b.width,b.height)),c=el('canvas',{width:Math.round(b.width*r),height:Math.round(b.height*r)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
  return new Promise((y,n)=>c.toBlob(o=>o?y(o):n(Error(`${f.name} could not be prepared`)),'image/jpeg',.86))}
// Photos live in two lists on a lake: `photos` (the lake) and `dam` (its dam). done(id,text,redraw) reports back to whichever part of the page asked.
const src=p=>hosted?`photos/${p.id}.jpg`:'/_blob/'+p.id, pictures=a=>(a||[]).filter(p=>/^[\w-]+$/.test(p.id)&&(assets&&db||!p.hidden));
const lakeDone=(id,m,redraw)=>{if(cur?.id!==id)return;if(redraw)journal(true);say(m)};
function controls(p,id,field,done){const r=el('button',{type:'button',className:'remove',textContent:'Remove photo'}),c=el('input',{type:'checkbox',id:'vis-'+p.id,checked:!p.hidden});
  r.onclick=()=>removePhoto(r,p.id,id,field,done);c.onchange=()=>showPhoto(c,p.id,id,field,done);return el('div',{className:'row'},el('label',{className:'vis'},c,'Visible'),r)}
async function addPhotos(fs,id,field,done){if(!fs.length)return;if(busy)return done(id,'Another photo is still being added. Try again in a moment.');busy=true;let n=0;const bad=[];
  for(const f of fs){done(id,`Adding photo ${n+bad.length+1} of ${fs.length}…`);try{const a=await assets.upload(await shrink(f));await save(id,x=>({[field]:[...(x[field]||[]),{id:a.id,caption:''}]}));n++}catch(e){bad.push(e?.message||'upload failed')}}
  busy=false;done(id,(n?`${n} photo${n>1?'s':''} added. `:'')+(bad.length?`Not added: ${bad.join('; ')}.`:''),true)}
// Hidden photos stay on the owner's page, dimmed. This keeps them off the page for visitors; it does not make the file private.
async function showPhoto(c,pid,id,field,done){const on=c.checked;c.disabled=true;try{await save(id,x=>({[field]:(x[field]||[]).map(p=>p.id===pid?{...p,hidden:!on}:p)}));done(id,on?'Photo is visible to visitors.':'Photo is hidden from visitors.',true);$('vis-'+pid)?.focus()}
  catch(e){c.disabled=false;c.checked=!on;done(id,'Not changed: '+(e?.message||'no connection'))}}
async function removePhoto(b,pid,id,field,done){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Remove for good?';return}
  b.disabled=true;try{await save(id,x=>({[field]:(x[field]||[]).filter(p=>p.id!==pid)}));assets.delete(pid).catch(()=>{});done(id,'Photo removed.',true)}catch(e){b.disabled=false;done(id,'Not removed: '+(e?.message||'no connection'))}}
/* dam photos: on the lake's own page, and together in the section about dams */
let lastDam='',lastDams='';
const damAlt=id=>'Dam at '+by.get(id).name;
const addButton=(id,text,ids,done)=>{const f=el('input',{type:'file',id,accept:'image/*',multiple:true});f.onchange=()=>addPhotos([...f.files],ids(),'dam',done);return el('label',{className:'btn'},text,f)};
function damPhotos(force){const b=$('damphotos');if(!b||!cur)return;const id=cur.id,own=!!(assets&&db),pics=pictures(docs.get(id)?.dam),key=JSON.stringify([id,own,pics]);if(!force&&b.firstChild&&key===lastDam)return;lastDam=key;
  const done=(i,m,redraw)=>{if(cur?.id!==i)return;if(redraw)damPhotos(true);const s=$('dammsg');if(s)s.textContent=m},k=[];
  if(pics.length)k.push(el('div',{className:'photos'},...pics.map(p=>{const f=el('figure',{className:p.hidden?'off':''},el('img',{src:src(p),alt:damAlt(id),loading:'lazy'}));if(own)f.append(controls(p,id,'dam',done));return f})));
  if(own)k.push(el('div',{className:'row'},addButton('dampic','Add dam photo',()=>id,done)));
  b.replaceChildren(...k,el('p',{id:'dammsg',role:'status'}))}
function damGallery(){const b=$('dampics'),own=!!(assets&&db),all=Object.keys(DAMS).flatMap(id=>pictures(docs.get(id)?.dam).map(p=>({p,id}))),key=JSON.stringify([own,all]);if(key===lastDams)return;lastDams=key;
  const was=$('damlake')?.value,m=$('damsmsg')?.textContent||'',k=[];
  if(all.length)k.push(el('div',{className:'photos'},...all.map(({p,id})=>el('figure',{className:p.hidden?'off':''},el('img',{src:src(p),alt:damAlt(id),loading:'lazy'}),el('figcaption',{},el('a',{href:'#'+id,textContent:by.get(id).name}),p.hidden?' (hidden)':'')))));
  if(own){const s=el('select',{id:'damlake'},...Object.keys(DAMS).map(i=>by.get(i)).sort((a,b)=>a.name.localeCompare(b.name)).map(l=>el('option',{value:l.id,textContent:l.name})));if(was)s.value=was;
    k.push(el('div',{className:'row',id:'damadd'},el('label',{},'Dam at',s),addButton('damspic','Add dam photo',()=>s.value,(i,m)=>{const e=$('damsmsg');if(e)e.textContent=m})))}
  b.replaceChildren(...k,el('p',{id:'damsmsg',role:'status',textContent:m}))}
function dotsDraw(){for(const m of[link,spots])for(const[i,a]of m)a.classList.toggle('todo',todo(i));dots.replaceChildren();for(const[i,x]of docs){const l=by.get(i);if(l&&full(x)&&!has(i)&&(ponds||named.has(i)))s('circle',{class:'has note',cx:l.x,cy:l.y},dots)}mark(cur);draw();latest();grid();plist();damPhotos();damGallery()}
(async()=>{const use=async n=>{try{return await self.claude?.use?.(n)??null}catch{return null}};
  // Outside Claude (such as on GitHub Pages) the site is read-only and shows what field-notes.json holds.
  if(!self.claude?.use){hosted=true;try{const r=await fetch('field-notes.json');if(!r.ok)throw 0;docs=new Map(Object.entries(await r.json()));storage='on'}catch{storage='off'}dotsDraw();return journal(true)}
  const t=setTimeout(()=>{if(storage==='wait'){storage='off';journal()}},15000);
  use('assets').then(a=>{assets=a;journal();damGallery()});
  db=await use('db');if(!db){storage='off';return journal()}damGallery();
  db.collection('lakes').onSnapshot(q=>{clearTimeout(t);storage='on';docs=new Map(q.docs.map(d=>[d.id,d.data()]));dotsDraw();journal()},()=>{clearTimeout(t);storage='off';journal()})})();

/* ---------- directory ---------- */
$('reg').innerHTML='<option value="">All areas</option>'+Object.entries(REGIONS).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
// "Photographed", which turns into the visit date on hover.
const got=id=>{const d=day(docs.get(id).visited).replace(/^(\w{3})\w+/,'$1');return`<span class="got${d?' dated':''}"><span>Photographed</span>${d?`<span class="when">${d}</span>`:''}</span>`};
function grid(){const q=$('q').value.trim().toLowerCase(),r=$('reg').value,o=$('sort').value,st=$('state').value;
  const a=LAKES.filter(l=>(!q||l.name.toLowerCase().includes(q))&&(!r||l.region===r)&&(!st||(st==='done')===has(l.id))).sort((a,b)=>o==='name'?a.name.localeCompare(b.name):b[o]-a[o]);
  $('count').textContent=a.length?`${a.length} lake${a.length>1?'s':''}`:'No lakes match. Try part of the name, or all areas.';
  $('grid').innerHTML=a.map(l=>{const[x,y,w,h]=l.box,S=112;return`<li><a href="#${l.id}"${todo(l.id)?' class="todo"':''}><svg viewBox="${x+w/2-S/2} ${y+h/2-S/2} ${S} ${S}" aria-hidden="true"><path d="${l.d}"/></svg><div><strong>${esc(l.name)}</strong><span>${ac(l.acres)} acres, ${num(l.elev)} ft</span>${has(l.id)?got(l.id):''}</div></a></li>`}).join('')}
/* unnamed lakes: their own list, shown or hidden with the switch */
function plist(){$('pondbox').hidden=!ponds;if(!ponds)return;const q=$('pq').value.trim().toLowerCase(),st=$('pstate').value,o=$('psort').value,near=l=>l.where.replace(/^.* of /,'');
  const a=SMALL.filter(l=>(!q||(l.name+' '+l.where).toLowerCase().includes(q))&&(!st||(st==='done')===has(l.id))).sort((a,b)=>o==='near'?near(a).localeCompare(near(b))||parseFloat(a.where)-parseFloat(b.where):b[o]-a[o]);
  const n=SMALL.filter(l=>has(l.id)).length;$('pcount').textContent=(a.length?`${a.length} lake${a.length>1?'s':''}`:'No lakes match. Try another named lake.')+(storage==='on'?` · ${n} of ${SMALL.length} photographed`:'');
  $('pmore').hidden=all||a.length<=48;$('pmore').textContent=`Show all ${a.length}`;
  $('plist').innerHTML=(all?a:a.slice(0,48)).map(l=>`<li><a href="#${l.id}"><strong>${esc(l.name==='Unnamed lake'?l.where:l.name+', '+l.where)}</strong><span>${ac(l.acres)} acre${l.acres===1?'':'s'}, ${num(l.elev)} ft</span>${has(l.id)?got(l.id):''}</a></li>`).join('')}
for(const i of['pq','pstate','psort'])$(i).addEventListener('input',plist);$('pmore').onclick=()=>{all=true;plist()};
function setPonds(on,keep){ponds=on;$('ponds1').checked=$('ponds2').checked=on;map.classList.toggle('ponds',on);if(keep)try{localStorage.setItem('ponds',on?'1':'')}catch{}
  dotsDraw();if(!on&&cur&&!named.has(cur.id))location.hash='home'}
for(const i of['ponds1','ponds2'])$(i).onchange=e=>setPonds(e.target.checked,true);
for(const i of['q','reg','state','sort'])$(i).addEventListener('input',grid);
const chips=t=>Object.keys(DAMS).filter(i=>DAMS[i]===t).map(i=>`<a href="#${i}">${esc(by.get(i).name)}</a>`).join('');
$('dflow').innerHTML=chips('flow');$('dlevel').innerHTML=chips('level');$('one').textContent=list(ONE_NIGHT);$('stock').textContent=list(NO_STOCK);

/* ---------- routes ---------- */
function route(first){const h=location.hash.slice(1),l=by.get(h)||null,was=cur;if(l&&!ponds&&!named.has(h))setPonds(true);link.get(cur?.id)?.classList.remove('on');cur=l;mark(l);link.get(h)?.classList.add('on');
  $('below').hidden=!!l;$('tip').hidden=true;document.title=(l?l.name+' · ':'')+'Lakes of Emigrant Wilderness';
  if(l){lakePage(l);fly(around(l));if(first!==true)scrollTo(0,0)}
  else{form=rform=null;if(first===true||was||!panel.firstChild){home();fly(whole())}const t=['lakes','unnamed','dams','plan','about'].includes(h)&&$(h);t?t.scrollIntoView():first!==true&&scrollTo(0,0)}}
addEventListener('hashchange',route);
const hot=self.claude?.hot;hot?.snapshot?.(()=>({form,rform}));
const start=d=>{if(d?.form&&by.has(d.form.id)&&location.hash.slice(1)===d.form.id)form=d.form;if(d?.rform&&by.has(d.rform.id)&&location.hash.slice(1)===d.rform.id)rform=d.rform;W=box.clientWidth;H=box.clientHeight;v=clamp(whole());let p='';try{p=localStorage.getItem('ponds')}catch{}setPonds(!!p);route(true)};
hot?.ready?hot.ready(start):start(hot?.data);
}
