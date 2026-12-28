{
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg', still=matchMedia('(prefers-reduced-motion:reduce)');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n in e?e[n]=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
const s=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);p&&p.append(e);return e};
const num=n=>n.toLocaleString('en-US'), ac=n=>n>=10?num(Math.round(n)):String(n);
const by=new Map(LAKES.map(l=>[l.id,l]));
let hosted=false,cur=null, docs=new Map(), db=null, assets=null, storage='wait';

/* ---------- map ---------- */
const map=$('map'), box=$('mapbox'); let W=1,H=1,v={x:GEO.w/2,y:GEO.h/2,k:.5}, raf=0;
const relief=s('image',{width:GEO.w,height:GEO.h,preserveAspectRatio:'none'},map);
// Sharp detail for the part in view goes in these two groups. `dim` darkens the relief in dark mode.
const sharp=s('g',{},map);s('rect',{class:'dim',width:GEO.w,height:GEO.h},map);const rise=s('g',{class:'rise'},map);
s('path',{class:'veil','fill-rule':'evenodd',d:`M0 0H${GEO.w}V${GEO.h}H0Z${GEO.boundary}`},map);
s('path',{class:'stream',d:GEO.streams},map);s('path',{class:'out',d:GEO.waters},map);s('path',{class:'trail',d:GEO.trails+TRAIL_FILL},map);s('path',{class:'edge',d:GEO.boundary},map);
const link=new Map();
for(const l of LAKES){const a=s('a',{href:'#'+l.id,tabindex:-1,'aria-label':l.name},map);s('path',{class:'hit',d:l.d},a);s('path',{class:'w',d:l.d},a);a.dataset.id=l.id;link.set(l.id,a)}
const tall=s('g',{class:'shape tall'},map),top=s('g',{class:'shape'},map);
const marks=[],labels=[];
for(const [n,x,y] of GEO.heads){marks.push([s('path',{class:'head',d:'M0-7L7 6H-7Z'},top),x,y]);labels.push({n:n+' trailhead',x,y,p:900,min:0,dy:-12})}
const low=l=>l.d.split(/[MLZ]+/).filter(Boolean).map(p=>p.split(' ').map(Number)).reduce((a,b)=>b[1]>a[1]?b:a);
for(const l of LAKES)labels.push({n:l.name,x:low(l)[0],y:low(l)[1],p:l.acres,min:l.acres>40?0:l.acres>14?1:l.acres>5?1.6:2.2,dy:15,id:l.id});
for(const [n,x,y] of GEO.near)labels.push({n,x,y,p:30,min:.9,dy:18,minor:1});
for(const [n,x,y,e] of GEO.peaks)labels.push({n:n+' '+num(e)+' ft',x,y,p:20,min:1,dy:4,minor:1});
labels.sort((a,b)=>b.p-a.p);for(const l of labels){l.e=s('text',{'text-anchor':'middle',class:l.minor?'minor':''},top);l.e.textContent=l.n}
const dots=s('g',{class:'shape'},map);
/* simple map for the home page: outline, creeks and one dot per lake */
const sketch=$('sketch'),spots=new Map(),SK=[80,80,1140,1280];sketch.setAttribute('viewBox',SK.join(' '));
s('path',{d:GEO.outline},s('clipPath',{id:'inside'},sketch));s('path',{class:'creek',d:GEO.creeks,'clip-path':'url(#inside)'},sketch);s('path',{class:'line',d:GEO.outline},sketch);
for(const[n,x,y,a]of GEO.creekNames)s('text',{x,y,'text-anchor':'middle',transform:`rotate(${a} ${x} ${y})`},sketch).textContent=n;
for(const l of LAKES){const a=s('a',{href:'#'+l.id,tabindex:-1,'aria-label':l.name},sketch);s('circle',{cx:l.x,cy:l.y},a);spots.set(l.id,a)}
/* the same outline split into areas, on the Notes page */
const areaMap=$('areamap'),areaDots=new Map();areaMap.setAttribute('viewBox',SK.join(' '));
{const g=s('g',{'clip-path':'url(#inside2)'},areaMap);s('path',{d:GEO.outline},s('clipPath',{id:'inside2'},g));s('path',{class:'creek',d:GEO.creeks},g);s('path',{class:'split',d:AREA_LINES},g);s('path',{class:'line',d:GEO.outline},areaMap);
for(const l of LAKES)areaDots.set(l.id,s('circle',{cx:l.x,cy:l.y},areaMap));
for(const[x,y,...n]of AREA_NAMES){const t=s('text',{x,y,'text-anchor':'middle'},areaMap);n.forEach((w,i)=>{s('tspan',{x,dy:i?'1.15em':0},t).textContent=w+(i<n.length-1?' ':'')})}}
// Marks the lake whose page is open.
const here=s('g',{class:'here'},sketch);
function mark(l){here.replaceChildren();if(!l)return;const f=(l.x-SK[0])/SK[2],end=f>.6,mid=f>=.4&&!end;s('circle',{class:'ring',cx:l.x,cy:l.y},here);s('circle',{class:todo(l.id)?'todo':'',cx:l.x,cy:l.y},here);
  s('text',{x:l.x,y:l.y,'text-anchor':mid?'middle':end?'end':'start'},here).textContent=l.name}
const unit=()=>1/Math.min((sketch.clientWidth||1)/SK[2],(sketch.clientHeight||1)/SK[3]);
const spot=e=>{const m=sketch.getScreenCTM();if(!m)return null;const x=(e.clientX-m.e)/m.a,y=(e.clientY-m.f)/m.d;let i=null,d=22*unit();for(const l of LAKES){const q=Math.hypot(l.x-x,l.y-y);if(q<d){d=q;i=l.id}}return i};
// The lake's name beside the mouse, on every map style.
function showTip(i,e){const t=$('tip');t.hidden=!i||i===cur?.id;if(t.hidden)return;t.textContent=by.get(i).name;const r=box.getBoundingClientRect(),x=e.clientX-r.left;t.style.left=Math.max(4,Math.min(x+14,W-t.offsetWidth-4))+'px';t.style.top=e.clientY-r.top+16+'px'}
let lit=null;const light=i=>{if(i===lit)return;spots.get(lit)?.classList.remove('hot');lit=i;const a=spots.get(i);if(a)a.classList.add('hot')};
// Clicking the open lake again goes home. Not on a double click, and not while something is being edited.
const openLake=(i,e)=>{if(i!==cur?.id)location.hash=i;else if(e.detail<2&&!form)location.hash='home'};
sketch.addEventListener('click',e=>{e.preventDefault();const i=spot(e);if(i)openLake(i,e)});
sketch.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const i=spot(e);light(i);sketch.style.cursor=i?'pointer':'';showTip(i,e)});
sketch.addEventListener('pointerleave',()=>{light(null);$('tip').hidden=true});
// Map style: '' outline, '1' USGS, 'sat' satellite.
const mode=m=>{box.classList.toggle('detail',!!m);box.classList.toggle('sat',m==='sat');if(m)relief.setAttribute('href',m==='sat'?'satellite.jpg':'relief.jpg');for(const b of $('mode').children)b.setAttribute('aria-pressed',b.dataset.v===m);if(sketch.clientWidth)sketch.style.setProperty('--u',unit()+'px')};
for(const b of $('mode').children)b.onclick=()=>{const m=b.dataset.v;mode(m);$('tip').hidden=true;fly(cur?around(cur):whole());try{localStorage.setItem('usgs',m)}catch{}};
try{mode(localStorage.getItem('usgs')||'')}catch{}
const minK=()=>Math.max(W/GEO.w,H/GEO.h), maxK=14;
function clamp(q){q.k=Math.min(maxK,Math.max(minK(),q.k));const a=W/2/q.k,b=H/2/q.k;q.x=Math.min(GEO.w-a,Math.max(a,q.x));q.y=Math.min(GEO.h-b,Math.max(b,q.y));return q}
function draw(){clamp(v);const w=W/v.k,h=H/v.k,x0=v.x-w/2,y0=v.y-h/2;map.setAttribute('viewBox',`${x0} ${y0} ${w} ${h}`);
  map.classList.toggle('zoomed',v.k>minK()*1.05);
  const used=[],fs=W<500?13:14.5;for(const l of labels){const X=(l.x-x0)*v.k,Y=(l.y-y0)*v.k+l.dy,hw=l.n.length*fs*.29,on=l.id&&l.id===cur?.id;
    const r=[X-hw,Y-fs,X+hw,Y+4],ok=(on||v.k>=l.min)&&r[0]>2&&r[2]<W-2&&r[1]>0&&r[3]<H&&(on||!used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]));
    l.e.style.display=ok?'':'none';if(ok){used.push(r);l.e.setAttribute('x',l.x);l.e.setAttribute('y',l.y+l.dy/v.k);l.e.setAttribute('font-size',fs/v.k);l.e.setAttribute('stroke-width',3.5/v.k)}}
  for(const [e,x,y] of marks)e.setAttribute('transform',`translate(${x} ${y})scale(${1/v.k})`);
  for(const c of dots.children){c.setAttribute('r',6/v.k);c.setAttribute('stroke-width',2/v.k)}
  taken=used;clearTimeout(settle);settle=setTimeout(detail,140)}
// Close up, the topo map swaps in sharp relief and contour lines for the part in view. They come in squares of 100 map
// units: relief/<column>-<row>.webp, and lines/<column>-<row>.js with a contour every 40 feet and a heavier one every 200.
const CELL=100,squares=new Map(),lineFiles=new Map();let settle=0,taken=[];
const covers=(x,y,w,h,c=CELL)=>{const a=[];for(let j=Math.max(0,Math.floor(y/c));j*c<Math.min(GEO.h,y+h);j++)for(let i=Math.max(0,Math.floor(x/c));i*c<Math.min(GEO.w,x+w);i++)a.push(i+'-'+j);return a};
// Sharp pictures for the part in view. The satellite map has aerial photos in the same squares, photo/<column>-<row>.webp,
// and twice as sharp in half-size squares around the named lakes, photo/close/<column>-<row>.webp.
const wide=s('g',{},sharp),fine=s('g',{},sharp),pics=new Map(),lakeside=new Set(LAKES.flatMap(l=>covers(l.box[0]-6,l.box[1]-6,l.box[2]+12,l.box[3]+12)));
function sharpen(x,y,w,h,dense){const m=box.classList.contains('sat')?'sat':box.classList.contains('detail')?'topo':'',want=new Map(),add=(dir,c,g,n=CELL)=>want.set(`${dir}/${c}.webp`,[c,g,n]);
  if(m==='topo'&&dense>2.2)for(const c of covers(x,y,w,h))add('relief',c,wide);
  if(m==='sat'&&dense>4)for(const c of covers(x,y,w,h,CELL*2))add('photo',c,wide,CELL*2);
  if(m==='sat'&&dense>10.5)for(const c of covers(x,y,w,h))if(lakeside.has(c))add('photo/close',c,fine);
  for(const[u,p]of pics)if(!want.has(u)&&(p.m!==m||pics.size>(m==='sat'?16:60))){p.e.remove();pics.delete(u)}
  for(const[u,[c,g,n]]of want)if(!pics.has(u)){const[i,j]=c.split('-').map(Number),e=s('image',{href:u,x:i*n,y:j*n,width:Math.min(n,GEO.w-i*n),height:Math.min(n,GEO.h-j*n),preserveAspectRatio:'none'},g);pics.set(u,{e,m});e.onerror=()=>{e.remove();if(pics.get(u)?.e===e)pics.delete(u)}}}
const getLines=c=>{if(!lineFiles.has(c))lineFiles.set(c,new Promise((y,n)=>{const e=el('script',{src:`lines/${c}.js`});e.onload=()=>{const[big,small]=LINES[c];delete LINES[c];y({small,big:Object.values(big).join(''),index:Object.entries(big).map(([z,d])=>[z,uncoil(d)])})};e.onerror=()=>{lineFiles.delete(c);e.remove();n()};document.head.append(e)}));return lineFiles.get(c)};
// Line files hold steps from point to point, in 1/25ths of a map unit. This turns them back into points.
const uncoil=d=>d.split('M').filter(Boolean).map(t=>{const n=t.match(/-?\d+/g),p=[];let x=0,y=0;for(let i=0;i<n.length;i+=2)p.push([(x+=+n[i])/25,(y+=+n[i+1])/25]);return p});
function detail(){const w=W/v.k,h=H/v.k,x0=v.x-w/2,y0=v.y-h/2,topo=box.classList.contains('detail')&&!box.classList.contains('sat'),dense=v.k*Math.min(devicePixelRatio||1,2),near=new Set(topo&&v.k>=1.5?covers(x0,y0,w,h):[]);
  sharpen(x0,y0,w,h,dense);  rise.classList.toggle('close',v.k>=3.2);
  for(const[c,q]of squares)if(!near.has(c)&&(squares.size>80||!topo)){q.g.remove();squares.delete(c)}
  for(const c of near){if(!squares.has(c)){const q={g:s('g',{transform:'scale(.04)'},rise)};squares.set(c,q);getLines(c).then(l=>{if(squares.get(c)!==q)return;q.lines=l;s('path',{class:'small',d:l.small},q.g);s('path',{class:'big',d:l.big},q.g);clearTimeout(settle);settle=setTimeout(detail,60)}).catch(()=>{if(squares.get(c)===q)squares.delete(c);q.g.remove()})}}
  tall.replaceChildren();if(v.k<1.5)return;const X=x=>(x-x0)*v.k,Y=y=>(y-y0)*v.k,fs=12,lines=[...near].flatMap(c=>squares.get(c)?.lines?.index||[]);
  for(const o of heights(lines,X,Y,W,H,fs,r=>hit(r,taken),14))s('text',{transform:`translate(${x0+o.x/v.k} ${y0+o.y/v.k})rotate(${o.r})scale(${1/v.k})`,y:fs*.35,'font-size':fs,'text-anchor':'middle'},tall).textContent=num(+o.z)}
const hit=(r,a)=>a.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]);
// Finds the straightest, most level places along the contour lines to write their heights, spread out and clear of names.
function heights(lines,X,Y,w,h,fs,blocked,most){const half=fs*1.6,spots=[],put=[],count={},far=Math.min(w,h);
  for(const[z,a]of lines)for(const line of a){const q=line.map(p=>[X(p[0]),Y(p[1])]);if(!q.some(p=>p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h))continue;let d=0;const at=[0];for(let i=1;i<q.length;i++)at.push(d+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));
    let g=1;const on=m=>{let i=g;while(i>1&&at[i-1]>m)i--;while(i<q.length-1&&at[i]<m)i++;g=i;const f=(m-at[i-1])/(at[i]-at[i-1]||1);return[q[i-1][0]+(q[i][0]-q[i-1][0])*f,q[i-1][1]+(q[i][1]-q[i-1][1])*f]};
    for(let m=half+6;m<d-half-6;m+=14){const c=on(m);if(c[0]<0||c[1]<0||c[0]>w||c[1]>h)continue;const u=on(m-half),v=on(m+half),x=(u[0]+v[0])/2,y=(u[1]+v[1])/2,bend=Math.hypot(c[0]-x,c[1]-y)+(2*half-Math.hypot(v[0]-u[0],v[1]-u[1]));
      if(bend<5&&x>half+4&&y>half+4&&x<w-half-4&&y<h-half-4){let r=Math.atan2(v[1]-u[1],v[0]-u[0])*180/Math.PI;if(r>90)r-=180;if(r<-90)r+=180;spots.push({z,x,y,r,score:bend+Math.abs(r)/12})}}}
  spots.sort((a,b)=>a.score-b.score);
  for(const o of spots){if(put.length>=most)break;const a=Math.abs(Math.cos(o.r*Math.PI/180))*half+fs*.5,b=Math.abs(Math.sin(o.r*Math.PI/180))*half+fs*.5;
    if(count[o.z]>=2||put.some(u=>Math.hypot(u.x-o.x,u.y-o.y)<(u.z===o.z?far*.45:far*.17))||blocked([o.x-a,o.y-b,o.x+a,o.y+b]))continue;put.push(o);count[o.z]=(count[o.z]||0)+1}
  return put}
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
function nearest(e){const r=box.getBoundingClientRect(),x=v.x+(e.clientX-r.left-W/2)/v.k,y=v.y+(e.clientY-r.top-H/2)/v.k;let m=9e9,i;for(const l of LAKES){const[a,b,w,h]=l.box,d=Math.hypot(Math.max(a-x,0,x-a-w),Math.max(b-y,0,y-b-h))+l.acres*1e-5;if(d<m){m=d;i=l.id}}return i}
// The wheel zooms. Fully zoomed out, scrolling down moves the page instead; one continuous scroll keeps doing whichever it started with.
let wheelAt=0,paging=false;
map.addEventListener('wheel',e=>{const pinch=e.ctrlKey||e.metaKey,fresh=e.timeStamp-wheelAt>250;wheelAt=e.timeStamp;
  if(fresh||pinch)paging=!pinch&&e.deltaY>0&&v.k<=minK()*1.001;if(paging||!e.deltaY&&!pinch)return;e.preventDefault();cancelAnimationFrame(raf);
  const r=box.getBoundingClientRect(),d=e.deltaY*[1,33,400][e.deltaMode];v=zoom(Math.exp(-Math.max(-240,Math.min(240,d))*(pinch&&Math.abs(d)<50?.01:.0025)),e.clientX-r.left,e.clientY-r.top);draw()},{passive:false});
map.addEventListener('pointermove',e=>{const a=e.pointerType==='mouse'&&!ptr.size&&e.target.closest('a');showTip(a&&a.dataset.id,e)});
map.addEventListener('pointerleave',()=>$('tip').hidden=true);

/* ---------- panel ---------- */
const panel=$('panel');
const fact=(k,x)=>`<div><dt>${k}</dt><dd>${x}</dd></div>`;
const rank=l=>LAKES.filter(o=>o.acres>l.acres).length+1, ord=n=>n===1?'':n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')+' ';
const span=l=>[...LAKES].sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y)).filter(o=>o.id!==l.id).slice(0,3);
const has=id=>!!docs.get(id)?.photos?.length, todo=id=>storage==='on'&&!has(id), best=(f,s)=>[...LAKES].sort((a,b)=>s*(a[f]-b[f]))[0], group=l=>l.name.split(' – ')[0], AZ=[...LAKES].sort((a,b)=>group(a).localeCompare(group(b)));
// Lakes split into upper and lower stay together, placed by the biggest of them.
const most=l=>Math.max(...LAKES.filter(o=>group(o)===group(l)).map(o=>o.acres)), BIG=[...AZ].sort((a,b)=>most(b)-most(a)||group(a).localeCompare(group(b)));
const go=l=>`<a href="#${l.id}">${esc(l.name)}</a>`;
// A lake's own shoreline as a small picture beside its name.
const icon=l=>{const[x,y,w,h]=l.box,m=Math.max(w,h)*1.08;return`<svg class="icon" viewBox="${x+w/2-m/2} ${y+h/2-m/2} ${m} ${m}" aria-hidden="true"><path d="${l.d}"/></svg>`};
function home(){const hi=best('elev',-1),lo=best('elev',1);
  $('stage').className='';panel.innerHTML=`<h1>The <b>${LAKES.length}</b> Lakes of Emigrant Wilderness</h1><p>An attempt to photograph all the named lakes in Emigrant Wilderness, inspired by Mike Mullen’s <a href="https://www.lakesofyosemite.com/">Lakes of Yosemite</a>.</p>
  <dl class="stats"><div class="jump got"><dt><a href="#lakes" data-s="done">Photographed</a></dt><dd id="done">–</dd></div><div class="jump left"><dt><a href="#lakes" data-s="todo">Unphotographed</a></dt><dd id="todo">–</dd></div>${fact('Highest Lake: '+go(hi),num(hi.elev)+' ft')}${fact('Lowest Lake: '+go(lo),num(lo.elev)+' ft')}${fact('Off-Trail Lakes',LAKES.filter(l=>l.trail>=.1).length)}<div class="jump" id="hiked" hidden><dt><a href="#trips">Miles Hiked</a></dt><dd></dd></div></dl>
  <div id="latest" hidden></div><div><h3>Lakes by Area</h3><ul id="areas">${Object.entries(REGIONS).map(([k,n])=>`<li><a href="#lakes" class="name" data-r="${k}">${n}</a><span class="tally"><a href="#lakes" class="yes" data-r="${k}" data-s="done" title="Photographed in ${n}">–<i> photographed in ${n}</i></a><a href="#lakes" class="no" data-r="${k}" data-s="todo" title="Unphotographed in ${n}">–<i> unphotographed in ${n}</i></a><span>${LAKES.filter(l=>l.region===k).length} total</span></span></li>`).join('')}</ul></div>`;
  // An area name sets only the area and leaves the photo filter alone. A count sets both.
  for(const a of panel.querySelectorAll('[data-r],[data-s]'))a.onclick=e=>{e.preventDefault();$('reg').value=a.dataset.r||'';$('q').value='';if(a.dataset.s)$('state').value=a.dataset.s;grid();$('lakes').scrollIntoView()};latest()}
function latest(){const b=$('latest');if(!b)return;tripStats();if(storage==='on'){const n=LAKES.filter(l=>has(l.id)).length;$('done').textContent=n;$('todo').textContent=LAKES.length-n;
    for(const a of document.querySelectorAll('#areas [data-s]'))a.firstChild.textContent=LAKES.filter(l=>l.region===a.dataset.r&&has(l.id)===(a.dataset.s==='done')).length}
  const d=[...docs].filter(([i,x])=>by.has(i)&&full(x)).sort((a,b)=>String(b[1].visited||'').localeCompare(String(a[1].visited||''))).slice(0,6);
  b.hidden=!d.length;b.replaceChildren(el('h2',{textContent:'Lakes with Field Notes'}),...d.map(([i,x])=>el('a',{href:'#'+i,className:todo(i)?'todo':''},el('strong',{className:'name',innerHTML:esc(by.get(i).name)+icon(by.get(i))}),' ',el('span',{textContent:day(x.visited)}))))}
const full=x=>!!(x&&(x.text||x.visited||x.photos?.length));
const day=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d);return m?new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):''};
const short=d=>day(d).replace(/^(\w{3})\w+/,'$1');
const step=(l,d)=>AZ[(AZ.indexOf(l)+d+AZ.length)%AZ.length];
function lakePage(l){
  // Campfires are banned above 9,000 feet, and near Emigrant Lake.
  const fire=l.id==='emigrant-lake'?' (no campfires near the lake)':l.elev>9000?' (no campfires)':'';
  $('stage').className='lake';const tr=l.trail<.06?'':l.trail<.1?'Under 0.1 mi':l.trail.toFixed(1)+' mi';
  panel.innerHTML=`<div class="row"><a class="btn" href="#${step(l,-1).id}" aria-label="Previous lake, ${esc(step(l,-1).name)}">Previous</a><a class="btn" href="#${step(l,1).id}" aria-label="Next lake, ${esc(step(l,1).name)}">Next</a><button type="button" id="edit" class="main" hidden>Edit</button></div><div class="title"><h1>${esc(l.name)}</h1><p class="where"><span>${esc(REGIONS[l.region])}</span><span id="seen" hidden></span></p></div>
  <section id="editor" aria-label="Edit this lake"></section><section id="journal" aria-label="Photos"></section>
  <section id="notes"><h3>Notes</h3><div id="mine"></div><p id="noted" class="cap" hidden></p></section>
  <section id="about-lake"><h3>Public Description</h3><div id="reports"></div><p id="described" class="cap" hidden></p></section>
  <h3>More Information</h3>
  ${HAZARDS[l.id]?`<p class="warn">${esc(HAZARDS[l.id])}</p>`:''}
  <dl class="facts">${fact('Elevation',num(l.elev)+' ft'+fire)}${fact('Size',ac(l.acres)+(l.acres===1?' acre':' acres'))}${fact(l.parts<2?'Length':'Longest basin',l.long>=5280?(l.long/5280).toFixed(1)+' mi':num(l.long)+' ft')}${fact('Rank',rank(l)===1?'Largest':ord(rank(l))+'largest')}${fact('Closest trailhead',l.thmi==null?l.th:`${l.th}, ${l.thmi} mi in a straight line`)}${tr&&fact('Closest mapped trail',tr)}${ONE_NIGHT.includes(l.id)?fact('Camping','One-night limit'):''}${fact('Nearby lakes',`<span class="chips">${span(l).map(o=>`<a href="#${o.id}">${esc(o.name)}</a>`).join('')}</span>`)}</dl>
  <section id="topo" aria-label="Map around the lake" hidden><svg class="land" role="img"></svg><svg class="scale" aria-hidden="true"></svg><p class="cap">Contour lines are every 40 feet, heavier every 200. Dashed lines are trails.</p></section>`;
  topo(l);journal(true)}

/* ---------- contour map on each lake page ---------- */
// contours.js is only fetched once a lake page is opened.
let contours=null,topoWatch=null;
const getContours=()=>contours??=new Promise((y,n)=>{const e=el('script',{src:'contours.js'});e.onload=y;e.onerror=()=>{contours=null;e.remove();n()};document.head.append(e)});
// A path cut into its separate lines, each with its bounding box, so a small map only draws what it shows.
const cut=d=>d.split('M').filter(Boolean).map(t=>{const p=t.replace(/Z/g,'').split('L').map(q=>q.trim().split(/[ ,]+/).map(Number)),x=p.map(q=>q[0]),y=p.map(q=>q[1]);return{d:'M'+t,p,b:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]}});
let land=null;const terrain=()=>land??={streams:cut(CREEKS),trails:cut(GEO.trails+TRAIL_FILL),waters:cut(GEO.waters)};
const within=(q,rings)=>{let c=false;for(const{p}of rings)for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>q[1]!==p[j][1]>q[1]&&q[0]<(p[j][0]-p[i][0])*(q[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
// The creek leaving a lake, followed downstream. The lines run the way the water flows.
function outlet(l,streams){const rings=cut(l.d),from=new Map();for(const t of streams){const k=t.p[0].join();from.has(k)?from.get(k).push(t):from.set(k,[t])}
  const seen=new Set(),todo=streams.filter(t=>within(t.p[0],rings));while(todo.length){const t=todo.pop();if(seen.has(t))continue;seen.add(t);todo.push(...from.get(t.p.at(-1).join())||[])}return seen}
// The square of ground each lake's map shows.
const mapArea=l=>{const[x,y,w,h]=l.box,side=Math.max(118,Math.max(w,h)*1.38);return[x+w/2-side/2,y+h/2-side/2,side]};
function topo(l){const sec=$('topo'),[x,y,side]=mapArea(l);topoWatch?.disconnect();Promise.all([getContours(),...covers(x,y,side,side).map(getLines)]).then(([,...ground])=>{if(cur!==l||!sec.isConnected)return;sec.hidden=false;let w=0;
  topoWatch=new ResizeObserver(()=>{const n=Math.round(sec.clientWidth);if(n&&n!==w){w=n;drawTopo(l,ground,...sec.querySelectorAll('svg'),n)}});topoWatch.observe(sec)}).catch(()=>{sec.hidden=true})}
function drawTopo(l,ground,svg,ruler,P){const T=terrain(),[x0,y0,side]=mapArea(l),k=P/side,X=x=>(x-x0)*k,Y=y=>(y-y0)*k;
  const see=t=>t.b[0]<x0+side&&t.b[2]>x0&&t.b[1]<y0+side&&t.b[3]>y0,join=a=>a.map(t=>t.d).join('');
  svg.setAttribute('viewBox',`0 0 ${P} ${P}`);svg.setAttribute('aria-label',`Contour map of the area around ${l.name}`);svg.replaceChildren();
  const g=s('g',{transform:`translate(${-x0*k} ${-y0*k})scale(${k})`},svg),fine=s('g',{transform:'scale(.04)'},g);
  for(const q of ground){s('path',{class:'contour',d:q.small},fine);s('path',{class:'contour big',d:q.big},fine)}
  const st=T.streams.filter(see),down=outlet(l,T.streams);s('path',{class:'stream',d:join(st.filter(t=>!down.has(t)))},g);s('path',{class:'stream out',d:join(st.filter(t=>down.has(t)))},g);
  s('path',{class:'pond',d:join(T.waters.filter(see))},g);const trails=T.trails.filter(see);s('path',{class:'path',d:join(trails)},g);
  const near=LAKES.filter(o=>o!==l&&see({b:[o.box[0],o.box[1],o.box[0]+o.box[2],o.box[1]+o.box[3]]}));
  for(const o of near)s('path',{class:'pond',d:o.d},s('a',{href:'#'+o.id,tabindex:-1},g));s('path',{class:'mine',d:l.d},g);
  // Names first, then summits, then heights along the contour lines, each only where it has room.
  const fs=P<420?12:14,used=[],px=o=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const m of o.d.matchAll(/([\d.]+) ([\d.]+)/g)){const x=X(+m[1]),y=Y(+m[2]);if(x<0||y<0||x>P||y>P)continue;a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]},inside=r=>r[0]>4&&r[1]>4&&r[2]<P-4&&r[3]<P-4;
  const shapes=[l,...near].map(px);
  const tw=t=>t.length*fs*.56,write=(t,x,y,r,c,p=svg)=>{used.push(r);const e=s('text',{x,y,'font-size':fs,'text-anchor':'middle',class:c},p);e.textContent=t};
  const name=(o,c,p)=>{const[a,b,e,f]=px(o);if(e<a)return;const h=tw(o.name)/2+3,cx=Math.max(h+5,Math.min(P-h-5,(a+e)/2)),cy=(b+f)/2;
    for(const loose of c==='own'?[0,1]:[0])for(const[x,y]of[[cx,f+fs+4],[cx,b-8],[e+h+4,cy+fs/3],[a-h-4,cy+fs/3]]){const r=[x-h,y-fs,x+h,y+5];if(inside(r)&&!hit(r,used)&&(loose||!hit(r,shapes)))return write(o.name,x,y,r,c,p)}};
  name(l,'own',svg);for(const o of near.sort((a,b)=>b.acres-a.acres))name(o,'',s('a',{href:'#'+o.id,tabindex:-1},svg));
  for(const[x,y,z]of SUMMITS){const cx=X(x),cy=Y(y),n=GEO.peaks.find(q=>Math.hypot(q[1]-x,q[2]-y)<2),t=(n?n[0]+' ':'')+num(n?n[3]:Math.round(z/10)*10),h=tw(t)+4;
    for(const q of[cx+9,cx-9-h]){const r=[q-2,cy-fs/2-3,q+h,cy+fs/2+3],m=[cx-6,cy-6,cx+6,cy+6];if(inside(r)&&inside(m)&&!hit(r,used)&&!hit(r,shapes)){s('path',{class:'summit',d:`M${cx-4} ${cy-4}l8 8m0-8l-8 8`},svg);used.push(m);write(t,q+h/2,cy+fs*.35,r,'high');break}}}
  const tp=trails.flatMap(t=>t.p.map(q=>[X(q[0]),Y(q[1])]));
  for(const o of heights(ground.flatMap(q=>q.index),X,Y,P,P,fs,r=>hit(r,used)||hit(r,shapes)||tp.some(q=>q[0]>r[0]&&q[0]<r[2]&&q[1]>r[1]&&q[1]<r[3]),9))s('text',{transform:`translate(${o.x} ${o.y})rotate(${o.r})`,y:fs*.35,'font-size':fs*.88,'text-anchor':'middle',class:'height'},svg).textContent=num(+o.z);
  const m=k*GEO.mi;ruler.replaceChildren();ruler.setAttribute('viewBox',`0 0 ${P} 34`);s('path',{d:`M1 32H${m}M1 22V32M${m/2} 22V32M${m} 22V32M${m/4} 27V32M${m*.75} 27V32`},ruler);
  for(const[x,t]of[[0,'0'],[m/2,'0.5'],[m,'1 mi']])s('text',{x,y:15,'font-size':fs*.88,'text-anchor':x?'middle':'start'},ruler).textContent=t}

/* ---------- notes and photos ---------- */
let form=null,busy=false,queue=Promise.resolve();
const say=(t,at='msg')=>{const m=$(at);if(m)m.textContent=t};
const shown=x=>JSON.stringify([x?.visited||'',x?.text||'',x?.photos||[]]);
let last='';
function journal(force){const j=$('journal');if(!j||!cur)return;reports();const x=docs.get(cur.id),key=storage+!!assets+cur.id+shown(x);
  if(!force&&(form||key===last))return;last=key;if(force&&form?.id!==cur.id)form=null;
  // Photos sit under the lake's name. The owner's own notes go in the Notes section; the public description sits under them.
  const own=!!(assets&&db),pics=pictures(x?.photos),k=[],n=[];
  const old=$('journal').querySelector('.strip')?.scrollLeft||0;
  if(pics.length)k.push(figures(pics,cur.name,own,cur.id,lakeDone));
  if(own){const f=el('input',{type:'file',id:'pics',accept:'image/*',multiple:true});f.onchange=()=>addPhotos([...f.files],cur.id,lakeDone);k.push(el('div',{className:'row'},el('label',{className:'btn'},'Add photos',f)),el('p',{id:'msg',role:'status'}))}
  $('journal').replaceChildren(...k);const strip=$('journal').querySelector('.strip');if(strip&&!force)strip.scrollLeft=old;
  const seen=short(x?.visited);$('seen').hidden=!seen;$('seen').textContent=seen&&'Last visited '+seen;
  if(x?.text)n.push(el('p',{className:'entry',textContent:x.text}));
  if(storage==='off')n.push(el('p',{textContent:hosted?'Notes and photos could not be loaded. Try refreshing the page.':'Notes and photos can’t be loaded in this view. Open the site on claude.ai while signed in.'}));
  $('mine').replaceChildren(...n);const stamp=(id,on,d)=>{$(id).hidden=!on;$(id).textContent=on?'Last modified '+when(d):''},said=storage!=='wait'&&!!reportText(cur.id);
  // No notes, no section. The owner adds some with Edit at the top of the page.
  $('notes').hidden=!n.length;stamp('noted',x?.text&&x.noted,x?.noted);$('about-lake').hidden=!said;stamp('described',said,x?.described||NOTES_DATE);
  const e=$('edit');e.hidden=!!form||!own||storage!=='on';e.onclick=()=>{const t=reportText(cur.id);form={id:cur.id,visited:x?.visited||'',text:x?.text||'',reports:t,was:t,caps:{}};journal(true);$('visited').focus()};
  $('editor').replaceChildren(...form?[editor(pics)]:[],el('p',{id:'notemsg',role:'status'}))}
// A lake's or itinerary line's photos, with captions. The owner also gets the buttons under each one.
const figures=(pics,name,own,id,done)=>gallery(pics.map(p=>{const f=el('figure',{className:p.hidden?'off':''},el('img',{src:src(p),alt:p.caption||'Photo of '+name,loading:'lazy'}));
  if(p.caption)f.append(el('figcaption',{textContent:p.caption}));if(own)f.append(controls(p,id,done));return f}));
// Panoramas (twice as wide as tall, or more) each fill the width, on top. Of the rest, one photo fills the width and
// two or more go in a sideways gallery. A photo's shape is only known once it loads, and is then remembered.
const shapes=new Map();
function gallery(figs){const out=el('div',{className:'photoset'}),img=f=>f.querySelector('img'),wide=f=>shapes.get(img(f).src)>=2;let now='';
  const lay=()=>{const w=figs.filter(wide),rest=figs.filter(f=>!wide(f)),k=w.length+'/'+figs.map(f=>+wide(f));if(k===now)return;now=k;
    out.replaceChildren(...w.map(f=>el('div',{className:'photos'},f)),...rest.length>1?[strip(rest)]:rest.map(f=>el('div',{className:'photos'},f)))};
  for(const f of figs){const i=img(f),fit=()=>{if(!i.naturalWidth)return;const n=i.naturalWidth/i.naturalHeight;shapes.set(i.src,n);f.style.setProperty('--r',n);lay()};
    if(figs.length>1)i.loading='eager';if(shapes.has(i.src))f.style.setProperty('--r',shapes.get(i.src));if(i.complete)fit();i.addEventListener('load',fit)}
  lay();return out}
// Photos side by side, with arrows for a mouse.
function strip(figs){
  const t=el('div',{className:'strip',tabIndex:0,role:'group','aria-label':`${figs.length} photos, scroll sideways for more`},...figs);
  const arrow=(d,n,p)=>{const b=el('button',{type:'button',className:'arrow '+n.toLowerCase(),'aria-label':n+' photo',innerHTML:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`});
    b.onclick=()=>{const x=t.scrollLeft,at=figs.map(f=>f.offsetLeft-figs[0].offsetLeft),to=d>0?at.find(a=>a>x+8):at.filter(a=>a<x-8).pop();t.scrollTo({left:to??(d>0?t.scrollWidth:0),behavior:still.matches?'auto':'smooth'})};return b};
  const back=arrow(-1,'Previous','M15 5l-7 7 7 7'),on=arrow(1,'Next','M9 5l7 7-7 7'),ends=()=>{back.hidden=t.scrollLeft<4;on.hidden=t.scrollLeft>t.scrollWidth-t.clientWidth-4};
  t.addEventListener('scroll',ends,{passive:true});t.addEventListener('load',ends,true);const w=new ResizeObserver(()=>t.isConnected?ends():w.disconnect());w.observe(t);
  return el('div',{className:'gallery'},t,back,on)}
// One form for the visit date, notes, public description and photo captions.
function editor(pics){const d=el('input',{id:'visited',type:'date',value:form.visited}),t=el('textarea',{id:'text',value:form.text,maxLength:20000}),q=el('textarea',{id:'reporttext',value:form.reports,maxLength:20000}),src0=original(form.id);
  d.oninput=()=>form.visited=d.value;t.oninput=()=>form.text=t.value;q.oninput=()=>form.reports=q.value;
  const undo=el('button',{type:'button',textContent:'Restore original description',hidden:!src0||form.reports===src0});undo.onclick=()=>{q.value=form.reports=src0;undo.hidden=true};q.addEventListener('input',()=>undo.hidden=!src0||q.value===src0);
  const ok=el('button',{className:'main',textContent:'Save'}),no=el('button',{type:'button',textContent:'Cancel'}),f=el('form',{},el('label',{},'Date visited',d),el('label',{},'Notes',t),el('label',{},'Public description',q),el('div',{className:'row'},undo),...pics.map((p,n)=>{const i=el('input',{id:'cap-'+p.id,type:'text',value:form.caps[p.id]??p.caption??'',maxLength:200});i.oninput=()=>form.caps[p.id]=i.value;return el('label',{},pics.length>1?`Caption for photo ${n+1}`:'Photo caption',i)}),el('div',{className:'row'},ok,no));
  const close=()=>{journal(true);$('edit').focus()};no.onclick=()=>{form=null;close()};
  f.onsubmit=async e=>{e.preventDefault();ok.disabled=true;say('Saving…','notemsg');const w=form;try{await save(w.id,x=>({visited:w.visited,text:w.text.trim(),...w.reports===w.was?{}:{reports:w.reports.trim()===original(w.id)?null:w.reports.trim()},...w.text.trim()!==(x.text||'')?{noted:new Date().toISOString()}:{},...w.reports!==w.was?{described:new Date().toISOString()}:{},photos:(x.photos||[]).map(p=>p.id in w.caps?{...p,caption:w.caps[p.id].trim()}:p)}));if(form===w)form=null;if(cur?.id===w.id){close();say('Saved.','notemsg')}}catch(err){ok.disabled=false;say('Not saved: '+(err?.message||'no connection')+'. Your text is still here, so try again.','notemsg')}};
  return f}
// Public descriptions start as the text in notes.js. An edit is saved with the lake as `reports` and shown instead.
const original=id=>(NOTES[id]||[]).join('\n\n'), reportText=id=>docs.get(id)?.reports??original(id);
function reports(){const b=$('reports');if(b&&cur)b.replaceChildren(...reportText(cur.id).split(/\n\s*\n/).filter(t=>t.trim()).map(t=>el('p',{className:'entry',textContent:t.trim()})))}
// One write at a time. Always starts from what is stored now, so a photo added elsewhere is kept.
function save(id,change){const job=queue.then(async()=>{const ref=db.doc('lakes/'+id),n=await ref.get(),x=n.exists?n.data():{};if(!n.exists&&n.metadata?.fromCache)throw Error('the site is offline');
  const p=change(x);if(n.exists)await ref.update(p);else await ref.set({visited:'',text:'',photos:[],...p});docs.set(id,{...x,...p});dotsDraw()});queue=job.catch(()=>{});return job}
// Shrinks to 2400px and re-encodes, which also drops the photo's hidden GPS data.
async function shrink(f){let b;try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw Error(`${f.name} can’t be read here. Try a JPEG or PNG`)}
  const r=Math.min(1,2400/Math.max(b.width,b.height)),c=el('canvas',{width:Math.round(b.width*r),height:Math.round(b.height*r)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
  return new Promise((y,n)=>c.toBlob(o=>o?y(o):n(Error(`${f.name} could not be prepared`)),'image/jpeg',.86))}
// done(id,text,redraw) reports back to the lake page.
const src=p=>hosted?`photos/${p.id}.jpg`:'/_blob/'+p.id, pictures=a=>(a||[]).filter(p=>/^[\w-]+$/.test(p.id)&&(assets&&db||!p.hidden));
const lakeDone=(id,m,redraw)=>{if(cur?.id!==id)return;if(redraw)journal(true);say(m)};
function controls(p,id,done){const r=el('button',{type:'button',className:'remove',textContent:'Remove photo'}),c=el('input',{type:'checkbox',id:'vis-'+p.id,checked:!p.hidden});
  r.onclick=()=>removePhoto(r,p.id,id,done);c.onchange=()=>showPhoto(c,p.id,id,done);return el('div',{className:'row'},el('label',{className:'vis'},c,'Visible'),r)}
// Photos belong to a lake, or to one line of a trip's itinerary when the id reads "trip:<trip>:<line>".
function setPhotos(id,f){const[k,tid,gid]=id.split(':');if(k!=='trip')return save(id,x=>({photos:f(x.photos||[])}));
  return save('trips',x=>{let hit=false;const all=(x.trips||[]).map(t=>t.id!==tid?t:{...t,legs:(t.legs||[]).map(g=>g.id!==gid?g:(hit=true,{...g,photos:f(g.photos||[])}))});if(!hit)throw Error('that itinerary line was removed');return{trips:all}})}
async function addPhotos(fs,id,done){if(!fs.length)return;if(busy)return done(id,'Another photo is still being added. Try again in a moment.');busy=true;let n=0;const bad=[];
  for(const f of fs){done(id,`Adding photo ${n+bad.length+1} of ${fs.length}…`);try{const a=await assets.upload(await shrink(f));await setPhotos(id,l=>[...l,{id:a.id,caption:''}]);n++}catch(e){bad.push(e?.message||'upload failed')}}
  busy=false;done(id,(n?`${n} photo${n>1?'s':''} added. `:'')+(bad.length?`Not added: ${bad.join('; ')}.`:''),true)}
// Hidden photos stay on the owner's page, dimmed. This keeps them off the page for visitors; it does not make the file private.
async function showPhoto(c,pid,id,done){const on=c.checked;c.disabled=true;try{await setPhotos(id,a=>a.map(p=>p.id===pid?{...p,hidden:!on}:p));done(id,on?'Photo is visible to visitors.':'Photo is hidden from visitors.',true);$('vis-'+pid)?.focus()}
  catch(e){c.disabled=false;c.checked=!on;done(id,'Not changed: '+(e?.message||'no connection'))}}
async function removePhoto(b,pid,id,done){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Remove for good?';return}
  b.disabled=true;try{await setPhotos(id,a=>a.filter(p=>p.id!==pid));assets.delete(pid).catch(()=>{});done(id,'Photo removed.',true)}catch(e){b.disabled=false;done(id,'Not removed: '+(e?.message||'no connection'))}}
const when=d=>new Date(d).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
// The date on the Notes page is set by hand in index.html with each update, and shown in the reader's own time zone.
$('updated').textContent=when($('updated').dateTime);
function dotsDraw(){for(const m of[link,spots,areaDots])for(const[i,a]of m)a.classList.toggle('todo',todo(i));dots.replaceChildren();for(const[i,x]of docs){const l=by.get(i);if(l&&full(x)&&!has(i))s('circle',{class:'note',cx:l.x,cy:l.y},dots)}mark(cur);draw();latest();grid();tripPage()}
(async()=>{const use=async n=>{try{return await self.claude?.use?.(n)??null}catch{return null}};
  // Outside Claude (such as on GitHub Pages) the site is read-only and shows what field-notes.json holds.
  if(!self.claude?.use){hosted=true;try{const r=await fetch('field-notes.json');if(!r.ok)throw 0;docs=new Map(Object.entries(await r.json()));storage='on'}catch{storage='off'}dotsDraw();return journal(true)}
  const t=setTimeout(()=>{if(storage==='wait'){storage='off';journal()}},15000);
  use('assets').then(a=>{assets=a;journal()});
  db=await use('db');if(!db){storage='off';return journal()}
  db.collection('lakes').onSnapshot(q=>{clearTimeout(t);storage='on';docs=new Map(q.docs.map(d=>[d.id,d.data()]));dotsDraw();journal()},()=>{clearTimeout(t);storage='off';journal()})})();

/* ---------- directory ---------- */
$('reg').innerHTML='<option value="">All areas</option>'+Object.entries(REGIONS).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
// The visit date of a photographed lake, or "Photographed" when no date is saved.
const got=id=>`<span class="got">${short(docs.get(id).visited)||'Photographed'}</span>`;
function grid(){const q=$('q').value.trim().toLowerCase(),r=$('reg').value,st=$('state').value;
  const a=BIG.filter(l=>(!q||l.name.toLowerCase().includes(q))&&(!r||l.region===r)&&(!st||(st==='done')===has(l.id)));
  $('count').textContent=a.length?`${a.length} lake${a.length>1?'s':''}`:'No lakes match. Try part of the name, or all areas.';
  $('grid').innerHTML=a.map(l=>{const[x,y,w,h]=l.box,S=112;return`<li><a href="#${l.id}"${todo(l.id)?' class="todo"':''}><svg viewBox="${x} ${y+h/2-S/2} ${S} ${S}" preserveAspectRatio="xMinYMid" aria-hidden="true"><path d="${l.d}"/></svg><div><strong>${esc(l.name)}</strong><span>${ac(l.acres)} acres, ${num(l.elev)} ft</span>${has(l.id)?got(l.id):''}</div></a></li>`}).join('')}
for(const i of['q','reg','state'])$(i).addEventListener('input',grid);

/* ---------- trips ---------- */
// Saved trips live in one document beside the lakes: {trips:[{id,start,end,name,legs:[{id,leg,day,dest,poi,miles,up,down,photos}]}]}. Visits outside every saved
// trip still show: visit dates on back-to-back days count as one trip. A trip's lakes are the ones visited on its dates.
let trip=null,tripSaid={};
const tripDone=(id,m)=>{tripSaid={id,m};tripPage();say(m,'said-'+id)};
const nextDay=d=>new Date(Date.parse(d)+864e5).toISOString().slice(0,10), isDay=d=>/^\d{4}-\d\d-\d\d$/.test(d);
function trips(){const saved=(docs.get('trips')?.trips||[]).filter(t=>isDay(t.start)).map(t=>({...t,end:isDay(t.end)&&t.end>=t.start?t.end:t.start,saved:true}));
  const seen=LAKES.map(l=>[docs.get(l.id)?.visited,l]).filter(([d])=>isDay(d)).sort((a,b)=>a[0].localeCompare(b[0])),out=[...saved];let open=null;
  for(const[d]of seen){if(saved.some(t=>d>=t.start&&d<=t.end))continue;if(open&&d<=nextDay(open.end))open.end=d;else out.push(open={id:'visit-'+d,start:d,end:d})}
  for(const t of out)t.lakes=seen.filter(([d])=>d>=t.start&&d<=t.end).map(([,l])=>l);return out.sort((a,b)=>b.start.localeCompare(a.start))}
function span2(a,b){if(a===b)return short(a);const[x,y]=[short(a),short(b)];return a.slice(0,7)===b.slice(0,7)?x.replace(/,.*/,'')+'–'+ +b.slice(8)+', '+b.slice(0,4):(a.slice(0,4)===b.slice(0,4)?x.replace(/,.*/,''):x)+' – '+y}
const sum=(t,k)=>(t.legs||[]).reduce((n,g)=>n+(+g[k]>0?+g[k]:0),0), miles=t=>sum(t,'miles'), mi=n=>num(Math.round(n*10)/10), feet=n=>num(Math.round(n))+' ft';
const climb=(a,k)=>{const n=a.reduce((n,t)=>n+sum(t,k),0);return n?feet(n)+(a.every(t=>sum(t,k))?'':'+'):assets&&db?'–':''};
// The + means some trips have no miles saved yet, so the real total is higher.
function tripTotals(){const a=trips(),m=a.reduce((n,t)=>n+miles(t),0);return a.length?{first:short(a.at(-1).start),last:short(a.map(t=>t.end).sort().at(-1)),count:String(a.length),miles:m?mi(m)+(a.every(miles)?'':'+'):assets&&db?'–':'',up:climb(a,'up'),down:climb(a,'down')}:{}}
function tripStats(){const m=storage==='on'&&tripTotals().miles||'',d=$('hiked');d.hidden=!m;d.querySelector('dd').textContent=m}
function tripPage(force){if($('trips').hidden||trip&&!force)return;const own=!!(assets&&db)&&storage==='on',a=trips(),t=tripTotals(),b=[];
  $('tripsum').innerHTML=a.length?`<dl class="stats">${fact('First Trip',t.first)}${fact('Last Trip',t.last)}${fact('Trips',t.count)}${t.miles?fact('Miles Hiked',t.miles):''}${t.up?fact('Total Ascent',t.up):''}${t.down?fact('Total Descent',t.down):''}</dl>`:'';
  if(own&&trip?.id!=='new'){const n=el('button',{type:'button',id:'addtrip',textContent:'Add trip'});n.onclick=()=>openTrip({id:'new',start:'',end:'',name:''});b.push(n)}
  if(trip?.id==='new')b.push(el('article',{},tripForm()));
  for(const x of a){if(trip?.id===x.id){b.push(el('article',{},tripForm()));continue}
    const when=span2(x.start,x.end),info=[x.name&&when,miles(x)?mi(miles(x))+(miles(x)===1?' mile':' miles'):own?'Miles not added yet':''].filter(Boolean).join(' · ');
    const e=own&&el('button',{type:'button',textContent:'Edit','aria-label':'Edit '+(x.name||when)});if(e)e.onclick=()=>openTrip(x);
    const plan=itinerary(x,own),more=plan?[plan]:[];
    b.push(el('article',{},el('div',{className:'row'},el('h2',{textContent:x.name||when}),...e?[e]:[]),...info?[el('p',{textContent:info})]:[],...x.lakes.length?[el('p',{className:'chips'},...x.lakes.map(l=>el('a',{href:'#'+l.id,textContent:l.name})))]:[],...more))}
  if(!a.length&&!trip)b.push(el('p',{textContent:storage==='wait'?'Loading trips…':storage==='off'?'Trips could not be loaded. Try refreshing the page.':'No trips yet.'}));
  $('triplist').replaceChildren(...b)}
// Destinations are typed freely. One that matches a lake's name exactly becomes a link to it.
// The day number is counted from the trip's first day, so it can't disagree with the date.
const dayNo=(start,d)=>isDay(start)&&isDay(d)&&d>=start?String(Math.round((Date.parse(d)-Date.parse(start))/864e5)+1):'';
function itinerary(t,own){if(!t.legs?.length)return null;const c=(label,...k)=>el('td',{'data-label':label},...k),row=g=>{const l=LAKES.find(l=>l.name.toLowerCase()===(g.dest||'').toLowerCase());
    return[el('tr',{},c('Day',dayNo(t.start,g.day)),c('Date',isDay(g.day)?short(g.day).replace(/,.*/,''):''),c('Leg',g.leg||''),c('Destination',l?el('a',{href:'#'+l.id,textContent:g.dest}):g.dest||'',...g.poi?[el('p',{className:'poi',textContent:'Points of interest: '+g.poi})]:[]),c('Miles',g.miles!=null?mi(g.miles):''),c('Ascent',g.up!=null?feet(g.up):''),c('Descent',g.down!=null?feet(g.down):'')),...legPhotos(t,g,own)]};
  const total=(k,f)=>t.legs.some(g=>g[k]!=null)?f(sum(t,k)):'';
  return el('table',{className:'legs'},el('thead',{},el('tr',{},...['Day','Date','Leg','Destination','Miles','Ascent','Descent'].map(h=>el('th',{scope:'col',textContent:h})))),el('tbody',{},...t.legs.flatMap(row)),
    el('tfoot',{},el('tr',{},el('th',{scope:'row',colSpan:4,textContent:'Total'}),c('Miles',total('miles',mi)),c('Ascent',total('up',feet)),c('Descent',total('down',feet)))))}
// Each line's photos sit right under it. The owner also gets the button to add some.
function legPhotos(t,g,own){const pics=pictures(g.photos),key='trip:'+t.id+':'+g.id,name=g.dest||(isDay(g.day)?short(g.day):'the trip'),k=[];
  if(pics.length)k.push(figures(pics,name,own,key,tripDone));
  if(own&&g.id){const f=el('input',{type:'file',accept:'image/*',multiple:true,'aria-label':'Add photos for '+name});f.onchange=()=>addPhotos([...f.files],key,tripDone);k.push(el('div',{className:'row add'},el('label',{className:'btn'},'Add photos',f)),el('p',{id:'said-'+key,className:'cap',role:'status',textContent:tripSaid.id===key?tripSaid.m:''}))}
  return k.length?[el('tr',{className:'pics'},el('td',{colSpan:7},...k))]:[]}
let legNo=0;
function legForm(g,w,changed){const n=++legNo,f=(k,label,type,o={})=>{const i=el('input',{id:`leg${n}-${k}`,type,value:g[k]??'',...o});i.oninput=()=>{g[k]=i.value;changed()};return el('label',{className:'f-'+k},label,i)},N={min:'0',step:'any',inputMode:'decimal'};
  const rm=el('button',{type:'button',className:'remove',textContent:'Remove leg'}),box=el('fieldset',{className:'leg'},el('legend'),f('day','Date','date'),f('leg','Leg','text',{maxLength:20}),f('dest','Destination','text',{maxLength:120}),f('poi','Points of interest','text',{maxLength:500}),f('miles','Miles','number',N),f('up','Ascent (ft)','number',N),f('down','Descent (ft)','number',N),...pictures(g.photos).map((p,n,a)=>{const i=el('input',{type:'text',value:w.caps[p.id]??p.caption??'',maxLength:200});i.oninput=()=>w.caps[p.id]=i.value;return el('label',{className:'f-cap'},a.length>1?`Caption for photo ${n+1}`:'Photo caption',i)}),rm);
  rm.onclick=()=>{w.legs.splice(w.legs.indexOf(g),1);box.remove();changed();$('addleg').focus()};box.leg=g;return box}
function openTrip(x){tripSaid={};trip={...x,caps:{},legs:(x.legs||[]).map(g=>({...g}))};say('','tripmsg');tripPage(true);$('tstart').focus()}
function tripForm(){const w=trip,f=(id,type,k,label,o={})=>{const i=el('input',{id,type,value:w[k]??'',...o});i.oninput=()=>w[k]=i.value;return el('label',{},label,i)};
  const ok=el('button',{className:'main',textContent:'Save'}),no=el('button',{type:'button',textContent:'Cancel'}),rm=el('button',{type:'button',className:'remove',textContent:'Remove trip',id:'droptrip'});
  const done=m=>{trip=null;tripPage(true);say(m,'tripmsg')},write=async(change,m)=>{ok.disabled=rm.disabled=true;say('Saving…','tripmsg');try{let gone=[];await save('trips',x=>{const old=(x.trips||[]).find(t=>t.id===w.id),all=change((x.trips||[]).filter(t=>t.id!==w.id),old),kept=new Set((all.find(t=>t.id===w.id)?.legs||[]).map(g=>g.id));
      gone=(old?.legs||[]).filter(g=>!kept.has(g.id)).flatMap(g=>g.photos||[]);return{trips:all}});
    // Photos go with the line or trip they were on, but only once that is saved.
    for(const p of gone)assets.delete(p.id).catch(()=>{});
    if(trip===w)done(m)}catch(e){ok.disabled=rm.disabled=false;say('Not saved: '+(e?.message||'no connection')+'. Try again.','tripmsg')}};
  no.onclick=()=>done('');rm.onclick=()=>{if(rm.dataset.sure!=='1'){rm.dataset.sure='1';rm.textContent='Remove for good?';return}write(a=>a,'Trip removed.')};
  const list=el('div',{className:'leglist'}),total=el('p',{id:'legtotal'}),changed=()=>{total.textContent=`Total: ${mi(miles(w))} miles, ${feet(sum(w,'up'))} ascent, ${feet(sum(w,'down'))} descent`;for(const b of list.children)b.firstChild.textContent='Day '+(dayNo(w.start,b.leg.day)||'–')};
  const more=el('button',{type:'button',id:'addleg',textContent:'Add leg'});list.append(...w.legs.map(g=>legForm(g,w,changed)));changed();
  // A new leg starts on the day after the last one, and on the trip's first day when it is the first.
  more.onclick=()=>{const last=w.legs.at(-1),g={id:'l'+Date.now().toString(36)+w.legs.length,leg:String(w.legs.length+1),day:last?isDay(last.day)?nextDay(last.day):'':w.start,dest:'',poi:'',miles:'',up:'',down:''};w.legs.push(g);const b=legForm(g,w,changed);list.append(b);changed();b.querySelector('.f-dest input').focus()};
  const form=el('form',{},f('tstart','date','start','First day',{required:true}),f('tend','date','end','Last day'),f('tname','text','name','Name (optional)',{maxLength:120}),el('h3',{textContent:'Itinerary'}),list,el('div',{className:'row'},more),total,el('div',{className:'row'},ok,no,...w.saved?[rm]:[]));
  form.addEventListener('input',changed);form.onsubmit=e=>{e.preventDefault();let end=w.end||w.start;if(end<w.start)return say('The last day is before the first day.','tripmsg');
    const v=n=>n===''||n==null||!(+n>=0)?null:+n,legs=w.legs.map(g=>({id:g.id,leg:(g.leg||'').trim(),day:g.day||'',dest:(g.dest||'').trim(),poi:(g.poi||'').trim(),miles:v(g.miles),up:v(g.up),down:v(g.down),photos:g.photos||[]})).filter(g=>g.photos.length||g.dest||g.poi||g.miles!=null||g.up!=null||g.down!=null);
    if(legs.some(g=>g.day&&g.day<w.start))return say('One leg is before the first day of the trip.','tripmsg');for(const g of legs)if(g.day>end)end=g.day;
    write((a,old)=>[...a,{id:w.id==='new'?'t'+Date.now().toString(36):w.id,start:w.start,end,name:(w.name||'').trim(),legs:legs.map(g=>({...g,photos:(old?.legs?.find(o=>o.id===g.id)?.photos||[]).map(p=>p.id in w.caps?{...p,caption:w.caps[p.id].trim()}:p)}))}],'Saved.')};
  return form}

/* ---------- routes ---------- */
const PAGES=['trips','credits','about'];
// Links from before these lakes were split.
const MOVED={'wire-lakes':'upper-wire-lake','buck-lakes':'upper-buck-lake','chain-lakes':'upper-chain-lake','lewis-lakes':'upper-lewis-lake'};
function route(first){const h0=location.hash.slice(1),h=MOVED[h0]||h0,l=by.get(h)||null,was=cur,page=PAGES.includes(h)?h:'';
  // Trips, Notes (#credits) and About Me are their own pages: they take the place of the map and the lists.
  document.body.classList.toggle('solo',!!page);for(const i of PAGES)$(i).hidden=i!==page;if(page==='trips'){trip=null;tripPage(true)}for(const a of document.querySelectorAll('nav a'))a.toggleAttribute('aria-current',!!page&&a.hash==='#'+page);link.get(cur?.id)?.classList.remove('on');cur=l;mark(l);link.get(h)?.classList.add('on');
  $('below').hidden=!!l;$('tip').hidden=true;document.title=(l?l.name+' · ':'')+'Lakes of Emigrant Wilderness';
  if(l){lakePage(l);fly(around(l));if(first!==true)scrollTo(0,0)}
  else{form=null;if(first===true||was||!panel.firstChild){home();fly(whole())}h==='lakes'?$('lakes').scrollIntoView():first!==true&&scrollTo(0,0)}}
addEventListener('hashchange',route);
const hot=self.claude?.hot;hot?.snapshot?.(()=>({form}));
const start=d=>{if(d?.form&&by.has(d.form.id)&&location.hash.slice(1)===d.form.id)form={reports:reportText(d.form.id),was:reportText(d.form.id),...d.form};W=box.clientWidth;H=box.clientHeight;v=clamp(whole());dotsDraw();route(true)};
hot?.ready?hot.ready(start):start(hot?.data);
}
