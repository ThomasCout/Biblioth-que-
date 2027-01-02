"use strict";
/* Bibliothèque — app autonome (GitHub Pages). Données dans le navigateur (localStorage). */
const KEY="biblio.books.v1";
const STATUTS=["À lire","En cours","Lus"];
const FILTRES=["Tous","À lire","En cours","Lus"];
const state={books:[],filter:"Tous",q:"",shelves:6};
const $=s=>document.querySelector(s);
const I={
 cam:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
 bar:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5v14M8 5v14M12 5v14M16 5v14M20 5v14" stroke-width="1.6"/></svg>',
 pen:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
 chev:'<svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m1.5 1.5 6 6-6 6"/></svg>',
 star:'<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>',
 dots:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
 down:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
 up:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/></svg>'
};
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs||{})){if(k==="class")e.className=v;else if(k==="html")e.innerHTML=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v===true)e.setAttribute(k,"");else if(v!==false&&v!=null)e.setAttribute(k,v)}for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e}
const hash=s=>{let x=7;for(const c of s)x=(x*31+c.charCodeAt(0))>>>0;return x};
const fold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function toast(m){const t=$("#toast");t.textContent=m;t.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display="none",3200+m.length*45)}

/* ---------- Données (localStorage) ---------- */
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v))return v}catch{}return null}
function persist(localOnly){try{localStorage.setItem(KEY,JSON.stringify(state.books))}catch{toast("Stockage du navigateur plein : exporte ta bibliothèque.")}
  if(!localOnly&&window.Sync&&window.Sync.push)window.Sync.push(state.books)}
window.getLocalBooks=()=>state.books;
addEventListener("sync-books",e=>{if(!e.detail.length&&state.books.length)return;
  const loc=new Map(state.books.map(b=>[b.id,b]));let keep=0;
  state.books=e.detail.map(b=>{const l=loc.get(b.id),d=s=>(s||"").startsWith("data:");
    if(l&&d(l.cover)&&!d(b.cover)){keep++;return{...b,cover:l.cover}}return{...b}});
  persist(true);render();if(keep)persist();
  if(!state.books.length)restoreSeed();else setTimeout(()=>backfillCovers(false),1200)});
addEventListener("sync-state",()=>{if(menuOpen&&sheetOpen)openMenu();updateDot()});
async function restoreSeed(){
  const have=new Set(state.books.map(b=>b.id));
  const add=(window.SEED||[]).filter(x=>!have.has(x.id)).map(x=>({...x}));
  state.books=[...state.books,...add];persist();render();
  const S=window.Sync;
  if(!S||!S.available){toast(add.length+" livres restaurés (sur cet appareil)");return}
  if(!S.user){toast("Restaurés ici. Connecte-toi dans Réglages pour les enregistrer dans Firebase.");return}
  toast("Enregistrement dans Firebase…");
  try{const n=await S.flush(state.books);toast(n+" livres dans Firebase (relu sur le serveur) ✓")}
  catch(e){toast(fbErr(e))}}
function fbErr(e){const c=e&&e.code||"";
  if(e&&e.message==="timeout")return"Firebase ne répond pas. Les livres sont gardés ici, réessaie.";
  if(c==="permission-denied")return"Refusé par Firebase : les règles Firestore ne sont pas publiées.";
  if(c==="unavailable"||c==="failed-precondition")return"Firebase injoignable (base Firestore créée ?). Code : "+c;
  if(c==="signedout")return"Tu n'es pas connecté.";
  return"Erreur Firebase : "+(c||(e&&e.message)||"inconnue")}
async function checkFirebase(){
  const S=window.Sync;if(!S||!S.available){toast("Firebase n'est pas activé");return}
  toast("Vérification…");
  try{const v=await S.verify();toast(v.n+" livres dans Firebase · "+v.path)}catch(e){toast(fbErr(e))}}
function init(){
  let b=load();
  if(!b){b=(window.SEED||[]).map(x=>({...x}));state.books=b;persist()}
  state.books=b;
}
const find=id=>state.books.find(b=>b.id===id);
const uid=()=>"b"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function saveBook(f,id){
  const data={title:f.title.trim(),author:f.author.trim(),pages:Math.max(0,parseInt(f.pages,10)||0),genre:f.genre.trim(),status:f.status,rating:f.rating||0,cover:f.cover||"",isbn:f.isbn||""};
  if(id){Object.assign(find(id),data)}
  else state.books.push({id:uid(),...data,added:new Date().toLocaleDateString("sv-SE"),rank:Date.now()});
  persist();render();setTimeout(()=>backfillCovers(false),400);
}
function sorted(){return[...state.books].sort((a,b)=>(b.added||"").localeCompare(a.added||"")||(b.rank||0)-(a.rank||0))}

/* ---------- Couvertures ---------- */
const PAL=[(h)=>["#111111","#ffffff"],(h)=>["#f3f3f0","#111111"],(h)=>["hsl("+h+" 68% 46%)","#ffffff"],(h)=>["hsl("+h+" 42% 84%)","#1a1a1a"],(h)=>["hsl("+h+" 46% 24%)","#f3eee4"],(h)=>["hsl(18 90% 53%)","#ffffff"],(h)=>["hsl("+h+" 18% 70%)","#111111"],(h)=>["#1d4ed8","#ffffff"]];
function pal(title){const x=hash(title||"");const v=x%PAL.length;const[b,f]=PAL[v]((x>>3)%360);return{b,f,v,x}}
function coverFace(b){
  const p=pal(b.title);
  const face=h("span",{class:"face",style:"--b:"+p.b+";--f:"+p.f});
  const gen=()=>h("span",{class:"gen"},h("span",null,h("span",{class:"t"},b.title),h("span",{class:"a"},b.author)),h("span"));
  if(b.cover){
    const img=h("img",{src:b.cover,alt:"",decoding:"async",referrerpolicy:"no-referrer"});
    img.addEventListener("error",()=>{img.replaceWith(gen())});
    img.addEventListener("load",()=>{if(img.naturalWidth<=2)img.replaceWith(gen())});
    face.append(img);
  }else face.append(gen());
  return face}
function bookEl(b,onclick){return h(onclick?"button":"div",{class:"book","aria-label":b.title,onclick},coverFace(b))}
/* livre dans une rangée : tranche + couverture, qui se transforment l'une en l'autre */
function bk(b,onclick){
  const p=pal(b.title),y=hash((b.title||"")+"#");
  const sh=150+(y%64),ch=Math.round(sh*1.12);
  const sw=b.pages?Math.round(Math.min(48,Math.max(21,15+b.pages/15))):24+(p.x%12);
  const fs=Math.max(9,Math.min(15,Math.round(sw*.4)));
  const band=p.x%4===0?"7px":"0px",mr=p.x%3===0?"2px":"50%";
  const spine=h("span",{class:"sp",style:"font-size:"+fs+"px;--band:"+band+";--mr:"+mr},h("span",{class:"st"},b.title),h("span",{class:"mark"}));
  const cv=h("span",{class:"cv"},coverFace(b));
  return h("button",{class:"bk","aria-label":b.title,style:"--sw:"+sw+"px;--sh:"+sh+"px;--cw:"+Math.round(ch*.72)+"px;--ch:"+ch+"px;--b:"+p.b+";--f:"+p.f,onclick},spine,cv)}
async function resizeImage(file,max=420){
  const bmp=await createImageBitmap(file);
  const s=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",.75)}
function imgOk(url,ms=6000){return new Promise(res=>{const i=new Image();let done=false;const fin=v=>{if(!done){done=true;res(v)}};i.onload=()=>fin(i.naturalWidth>2);i.onerror=()=>fin(false);setTimeout(()=>fin(false),ms);i.referrerPolicy="no-referrer";i.src=url})}
async function firstCover(list){for(const u of list.filter(Boolean)){if(await imgOk(u))return u}return""}

/* ---------- Recherche : Google Books + Open Library ---------- */
const GENRES=[[/comic|graphic|manga/i,"BD"],[/fiction|novel|literary|roman/i,"Roman"],[/histor/i,"Histoire"],[/biograph|autobiograph|memoir/i,"Biographie"],[/philosoph/i,"Philosophie"],[/science fiction|sci-fi/i,"Science-fiction"],[/mystery|detective|crime|thriller|polar/i,"Polar"],[/self-help|personal/i,"Développement personnel"],[/poetry|poem/i,"Poésie"],[/politic/i,"Politique"],[/social science|sociolog|essay/i,"Essai"],[/science|nature|mathemat|physic|biolog/i,"Science"],[/business|econom/i,"Économie"],[/juvenile|young adult|children/i,"Jeunesse"],[/religio|spiritual/i,"Religion"],[/art|music|photograph/i,"Art"],[/cook|food/i,"Cuisine"],[/travel/i,"Voyage"]];
function mapGenre(x){const t=(Array.isArray(x)?x.join(" "):String(x||""));if(!t)return"";for(const[re,g]of GENRES)if(re.test(t))return g;return Array.isArray(x)?String(x[0]).split(/[\/,]/)[0].trim().slice(0,30):""}
async function jget(url){const r=await fetch(url);if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}
const isbnOf=ids=>(ids.find(x=>x.type==="ISBN_13")||ids.find(x=>x.type==="ISBN_10")||{}).identifier||"";
async function searchGoogle(q,isIsbn){
  const run=async extra=>{const j=await jget("https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&q="+encodeURIComponent(isIsbn?"isbn:"+q:q)+extra);return j.items||[]};
  let items=await run(isIsbn?"":"&langRestrict=fr");
  if(!items.length&&!isIsbn)items=await run("");
  return items.map(it=>{const v=it.volumeInfo||{};const isbn=isbnOf(v.industryIdentifiers||[]);
    let th=(v.imageLinks&&(v.imageLinks.thumbnail||v.imageLinks.smallThumbnail))||"";th=th.replace(/^http:/,"https:").replace("&edge=curl","");
    return{title:(v.title||"").trim(),author:(v.authors||[]).join(", "),pages:v.pageCount||0,genre:mapGenre(v.categories),isbn,covers:[isbn?`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`:"",th]}});
}
async function searchOpenLib(q,isIsbn){
  const f="&limit=8&fields=title,author_name,number_of_pages_median,isbn,subject,cover_i";
  const j=await jget("https://openlibrary.org/search.json?"+(isIsbn?"isbn="+encodeURIComponent(q):"q="+encodeURIComponent(q)+"&lang=fre")+f);
  return(j.docs||[]).map(d=>{const isbn=(d.isbn||[]).find(x=>x.length===13)||(d.isbn||[])[0]||"";
    return{title:(d.title||"").trim(),author:(d.author_name||[]).slice(0,2).join(", "),pages:d.number_of_pages_median||0,genre:mapGenre((d.subject||[]).slice(0,8)),isbn,
      covers:[d.cover_i?`https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg?default=false`:"",isbn?`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`:""]}});
}
async function lookup(q,isIsbn){
  const [g,o]=await Promise.allSettled([searchGoogle(q,isIsbn),searchOpenLib(q,isIsbn)]);
  if(g.status==="rejected"&&o.status==="rejected")throw new Error("network");
  const all=[...(g.value||[]),...(o.value||[])].filter(x=>x.title);
  const seen=new Set(),out=[];
  for(const x of all){const k=fold(x.title)+"|"+fold(x.author).split(/[ ,]/)[0];if(seen.has(k))continue;seen.add(k);out.push(x)}
  return out.slice(0,8);
}

/* ---------- Bibliothèque en 3D (rayon de livres) ---------- */
state.axis="x";
const CR={items:[],P:[],pos:0,vel:0,raf:0,drag:null,goal:null,focus:-1,list:[],dims:{w:0,h:0}};
const thick=b=>Math.round(Math.min(44,Math.max(18,14+(b.pages||240)/14)));
function crDims(){
  const vw=innerWidth,vh=innerHeight,land=vw>vh;
  const hh=land?Math.min(vh*.56,340):Math.min(vh*.34,330,vw*.37/.68);
  return{w:hh*.68,h:hh}}
/* un livre = boîte 3D : couverture, dos (des deux côtés), quatrième de couverture */
function buildBook(b,w,hh,t,ax,crate){
  const p=pal(b.title),fs=Math.max(10,Math.min(15,Math.round(t*.42)));
  const sh=[];
  const face=(cls,css,inner)=>{const f=h("div",{class:"fc "+cls,style:css},inner);if(crate){const s=h("i",{class:"sh"});sh.push(s);f.append(s)}return f};
  const spine=()=>h("div",{class:"spn "+ax,style:"--b:"+p.b+";--f:"+p.f+";font-size:"+fs+"px"},h("span",{class:"st"},b.title),t>=28?h("span",{class:"sa"},b.author||""):null);
  const root=h("div",{class:"b3",style:`width:${w}px;height:${hh}px`});
  const cov=coverFace(b);
  root.append(
    face("front",`width:${w}px;height:${hh}px;transform:translateZ(${t/2}px)`,cov),
  );
  if(!crate)root.append(face("back",`width:${w}px;height:${hh}px;transform:rotateY(180deg) translateZ(${t/2}px);background:${p.b}`));
  if(ax==="x"){
    root.append(
      face("side",`width:${t}px;height:${hh}px;left:${(w-t)/2}px;transform:rotateY(-90deg) translateZ(${w/2}px)`,spine()),
      face("side",`width:${t}px;height:${hh}px;left:${(w-t)/2}px;transform:rotateY(90deg) translateZ(${w/2}px)`,spine()));
  }else{
    root.append(
      face("side",`width:${w}px;height:${t}px;top:${(hh-t)/2}px;transform:rotateX(90deg) translateZ(${hh/2}px)`,spine()),
      face("side",`width:${w}px;height:${t}px;top:${(hh-t)/2}px;transform:rotateX(-90deg) translateZ(${hh/2}px)`,spine()));
  }
  root._sh=sh;return root}
function crBuild(){
  const scene=$("#scene"),keep=CR.list[CR.focus]&&CR.list[CR.focus].id;
  const nl=sorted().filter(b=>(state.filter==="Tous"||b.status===state.filter)&&(state.genre==="Tous"||b.genre===state.genre));
  const sig=nl.map(b=>b.id+"|"+b.title+"|"+(b.pages||0)).join("~")+"#"+Math.round(innerWidth)+"x"+Math.round(innerHeight);
  if(sig===CR.sig&&CR.items.length===nl.length){
    nl.forEach((b,i)=>{const it=CR.items[i];it.b=b;if(it.cov!==b.cover){it.cov=b.cover;it.el.querySelector(".fc.front").replaceChildren(coverFace(b))}});
    CR.list=nl;crCaption();return}
  CR.sig=sig;CR.list=nl;
  CR.dims=crDims();const ax=state.axis,{w,h:hh}=CR.dims;
  scene.replaceChildren();CR.items=[];CR.P=[];let acc=0;
  CR.list.forEach((b,i)=>{
    const r=(hash(b.title+"#")%100)/100,k=.9+.1*r,t=thick(b);
    const bw=ax==="x"?w*k:w*k,bh=ax==="x"?hh*k:w*k/.68;
    const el=h("div",{class:"cb",style:`width:${bw}px;height:${bh}px;margin:${-bh/2}px 0 0 ${-bw/2}px`,"data-i":i},buildBook(b,bw,bh,t,ax,true));
    scene.append(el);CR.items.push({el,b,t,w:bw,h:bh,cov:b.cover,sh:el.firstChild._sh,vis:true,tf:"",d:-1,z:0});
    CR.P.push(acc+t/2);acc+=t+1;
  });
  scene.dataset.axis=ax;$("#stage").dataset.ax=ax;
  $("#empty").hidden=!!CR.list.length;
  if(!CR.list.length){$("#empty").replaceChildren(h("b",null,state.books.length?"Rien dans cette catégorie":"Rien ici pour l'instant"),h("span",null,state.books.length?"Choisis une autre catégorie.":"Touche + pour ajouter ton premier livre."),state.books.length?null:h("button",{class:"btn",onclick:()=>restoreSeed()},"Restaurer mes 40 livres"))}
  const idx=keep?CR.list.findIndex(b=>b.id===keep):-1;
  const f=Math.max(0,idx);CR.focus=-1;CR.pos=CR.P[f]||0;CR.vel=0;CR.goal=null;crFrame();
}
function crLayout(){
  const ax=state.axis,{w,h:hh}=CR.dims,base=ax==="x"?w:hh,half=(ax==="x"?innerWidth:innerHeight)/2+90;
  const land=innerWidth>innerHeight,J=base*(land?.56:.42),K=base*(land?.3:.24),R=base*.7;
  let best=0,bd=1e9;
  const n=CR.items.length;
  for(let i=0;i<n;i++){
    const it=CR.items[i],u=CR.P[i]-CR.pos,a=Math.abs(u);
    if(a<bd){bd=a;best=i}
    if(a>half){if(it.vis){it.el.style.display="none";it.vis=false}continue}
    if(!it.vis){it.el.style.display="";it.vis=true}
    const s=u<0?-1:1,g=a+J*Math.tanh(a/10)+K*Math.tanh(a/R),A=90*Math.tanh(a/42),z=150*Math.exp(-Math.pow(a/80,2)),x=s*g;
    const tf=ax==="x"?`translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-s*A).toFixed(2)}deg)`:`translate3d(0,${x.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(s*A).toFixed(2)}deg)`;
    if(tf!==it.tf){it.tf=tf;it.el.style.transform=tf}
    const d=Math.round(A/90*55)/100;
    if(d!==it.d){it.d=d;const sh=it.sh;for(let k=0;k<sh.length;k++)sh[k].style.opacity=d}
    const zi=1000-Math.round(a);if(zi!==it.z){it.z=zi;it.el.style.zIndex=zi}
  }
  if(best!==CR.focus){CR.focus=best;crCaption()}
}
function crCaption(){
  const b=CR.items[CR.focus]&&CR.items[CR.focus].b,c=$("#cap3");
  c.replaceChildren(...(b?[h("b",null,b.title),h("span",null,[b.author,b.status].filter(Boolean).join(" · "))]:[]));c.style.visibility=b?"visible":"hidden"}
function crNear(){let best=0,bd=1e9;CR.P.forEach((p,i)=>{const d=Math.abs(p-CR.pos);if(d<bd){bd=d;best=i}});return best}
function crFrame(){if(!CR.raf)CR.raf=requestAnimationFrame(crTick)}
function crTick(){
  CR.raf=0;if(!CR.P.length){return}
  let busy=false;
  if(!CR.drag){
    if(CR.goal!=null){const d=CR.P[CR.goal]-CR.pos;if(Math.abs(d)>.4){CR.pos+=d*.16;busy=true}else{CR.pos=CR.P[CR.goal];CR.goal=null}}
    else if(Math.abs(CR.vel)>.25){CR.pos+=CR.vel;CR.vel*=.94;busy=true}
    else{CR.vel=0;const t=CR.P[crNear()],d=t-CR.pos;if(Math.abs(d)>.4){CR.pos+=d*.2;busy=true}else CR.pos=t}
  }
  const lo=CR.P[0],hi=CR.P[CR.P.length-1];
  if(CR.pos<lo){CR.pos=lo;CR.vel=0}if(CR.pos>hi){CR.pos=hi;CR.vel=0}
  crLayout();if(busy||CR.drag)crFrame();
}
function crGo(i){CR.goal=Math.max(0,Math.min(CR.P.length-1,i));CR.vel=0;crFrame()}
(function crInput(){
  const st=$("#stage");let sx=0,sy=0,lx=0,lt=0,moved=0,down=false;
  const coord=e=>state.axis==="x"?e.clientX:e.clientY;
  st.addEventListener("pointerdown",e=>{if(!CR.P.length)return;down=true;CR.drag=true;CR.goal=null;sx=e.clientX;sy=e.clientY;lx=coord(e);lt=performance.now();moved=0;CR.vel=0;st.setPointerCapture(e.pointerId)});
  st.addEventListener("pointermove",e=>{if(!down)return;const c=coord(e),d=c-lx,now=performance.now(),dt=Math.max(1,now-lt);
    moved=Math.max(moved,Math.hypot(e.clientX-sx,e.clientY-sy));CR.pos-=d*.9;CR.vel=.8*CR.vel+.2*(-d*.9*16/dt);lx=c;lt=now;crFrame()});
  const up=e=>{if(!down)return;down=false;CR.drag=false;
    if(moved<8){const el=document.elementFromPoint(e.clientX,e.clientY),cb=el&&el.closest&&el.closest(".cb");
      if(cb){const i=+cb.dataset.i;if(i===crNear())openDetail(CR.items[i].b.id);else crGo(i)}}
    else if(performance.now()-lt>90)CR.vel=0;
    crFrame()};
  st.addEventListener("pointerup",up);st.addEventListener("pointercancel",up);
  st.addEventListener("wheel",e=>{e.preventDefault();CR.goal=null;CR.pos+=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*.8;CR.vel=0;crFrame()},{passive:false});
  addEventListener("keydown",e=>{if(sheetOpen||document.getElementById("srch")||document.getElementById("fiche"))return;
    if(["ArrowRight","ArrowDown"].includes(e.key))crGo(crNear()+1);if(["ArrowLeft","ArrowUp"].includes(e.key))crGo(crNear()-1)});
  let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(crBuild,150)});
})();
state.genre="Tous";
/* petite fenêtre flottante ancrée à un coin */
function popover(side,build){
  closePop();
  const back=h("div",{id:"pop",class:"popback",onclick:e=>{if(e.target===back)closePop()}});
  const box=h("div",{class:"pop "+side});build(box);back.append(box);document.body.append(back);
  requestAnimationFrame(()=>back.classList.add("on"))}
function closePop(){const p=document.getElementById("pop");if(p){p.classList.remove("on");setTimeout(()=>p.remove(),180)}}
function filterPop(){
  popover("l",box=>{
    const counts={};state.books.forEach(b=>{if(b.genre)counts[b.genre]=(counts[b.genre]||0)+1});
    const genres=Object.entries(counts).sort((x,y)=>y[1]-x[1]).slice(0,12).map(x=>x[0]);
    const redraw=()=>{box.replaceChildren(
      h("div",{class:"pcap"},"Statut"),
      ...FILTRES.map(f=>{const n=f==="Tous"?state.books.length:state.books.filter(b=>b.status===f).length;
        return h("button",{class:"prow"+(state.filter===f?" on":""),onclick:()=>{state.filter=f;render();redraw()}},h("span",null,f),h("small",null,n))}),
      h("div",{class:"pcap"},"Genre"),
      ...["Tous",...genres].map(g=>h("button",{class:"prow"+(state.genre===g?" on":""),onclick:()=>{state.genre=g;render();redraw()}},h("span",null,g),h("small",null,g==="Tous"?"":counts[g]))))};
    redraw()})}
function actionPop(){
  const S=window.Sync,ico=p=>h("span",{class:"pi",html:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'});
  popover("r",box=>{box.append(
    h("button",{class:"prow",onclick:()=>{closePop();setTimeout(openAdd,120)}},ico('<path d="M12 5v14M5 12h14"/>'),h("span",null,"Ajouter un livre")),
    h("button",{class:"prow",onclick:()=>{closePop();setTimeout(openSearch,120)}},ico('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>'),h("span",null,"Rechercher")),
    h("button",{class:"prow",onclick:()=>{closePop();setTimeout(openMenu,120)}},ico('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),h("span",null,"Profil et réglages"),S&&S.status==="ok"?h("i",{class:"okdot"}):null))})}
function filterDot(){$("#filterBtn").classList.toggle("dot",state.filter!=="Tous"||state.genre!=="Tous")}
function render(){filterDot();crBuild()}

/* ---------- Feuilles ---------- */
let sheetOpen=false,onLeave=null;
function sheet({title,left,right,content}){
  menuOpen=false;
  if(onLeave){const f=onLeave;onLeave=null;f()}
  const s=$("#sheet");
  const lb=left?h("button",{onclick:left.fn},left.label):h("span");
  const rb=right?h("button",{onclick:right.fn,disabled:!!right.disabled},right.label):h("span");
  s.replaceChildren(h("div",{class:"bar"},lb,h("h2",null,title),rb),h("div",{id:"body"},content));
  if(!sheetOpen){sheetOpen=true;$("#dim").classList.add("on");requestAnimationFrame(()=>requestAnimationFrame(()=>s.classList.add("on")))}
  return{right:rb}}
function closeSheet(){menuOpen=false;if(onLeave){const f=onLeave;onLeave=null;f()}sheetOpen=false;$("#sheet").classList.remove("on");$("#dim").classList.remove("on")}
$("#dim").addEventListener("click",closeSheet);
addEventListener("keydown",e=>{if(e.key==="Escape"&&sheetOpen)closeSheet()});

function stats(b){
  const cell=(k,v,sub)=>h("div",null,h("small",null,k),h("b",null,v),sub?h("i",null,sub):null);
  return h("div",{class:"stats"},cell("Pages",b.pages?String(b.pages):"–","pages"),cell("Note",b.rating?b.rating+" / 5":"–","étoiles"),cell("Genre",b.genre||"–"," "))}
function openDetail(id){
  const b=find(id);if(!b||document.getElementById("fiche"))return;
  const land=innerWidth>innerHeight,W=Math.round(land?Math.min(innerHeight*.5,200):Math.min(innerWidth*.46,190)),Hh=Math.round(W/.68),t=thick(b);
  const book=buildBook(b,W,Hh,t,"x");book.classList.add("fb");
  let ry=-24,rx=-4,drag=null;
  const apply=()=>book.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;apply();
  const view=h("div",{class:"f-view"},h("div",{class:"f-persp"},book));
  view.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,ry,rx};view.setPointerCapture(e.pointerId)});
  view.addEventListener("pointermove",e=>{if(!drag)return;ry=drag.ry+(e.clientX-drag.x)*.6;rx=Math.max(-40,Math.min(40,drag.rx-(e.clientY-drag.y)*.4));apply()});
  const end=()=>{drag=null};view.addEventListener("pointerup",end);view.addEventListener("pointercancel",end);
  const body=h("div",{class:"f-body"});let tab="Infos";
  const row=(k,v)=>v?h("div",{class:"frow"},h("span",null,k),h("b",null,v)):null;
  const draw=()=>{
    const c=find(id);tabs.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.t===tab)));
    if(tab==="Infos"){
      body.replaceChildren(...[row("Auteur",c.author||"—"),row("Pages",c.pages?String(c.pages):""),row("Genre",c.genre),row("ISBN",c.isbn),
        row("Ajouté le",c.added?new Date(c.added+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}):"")].filter(Boolean));
    }else{
      const seg=h("div",{class:"tabs wide"},...STATUTS.map(s=>h("button",{"aria-pressed":String(c.status===s),onclick:()=>{find(id).status=s;persist();render();draw()}},s)));
      const stars=h("div",{class:"stars"},...[1,2,3,4,5].map(n=>h("button",{class:c.rating>=n?"on":"","aria-label":n+" étoiles",onclick:()=>{find(id).rating=find(id).rating===n?0:n;persist();draw()}},"★")));
      body.replaceChildren(h("div",{class:"frow col"},h("span",null,"Statut"),seg),h("div",{class:"frow col"},h("span",null,"Ma note"),stars))}};
  const tabs=h("div",{class:"tabs"},...["Infos","Lecture"].map(x=>h("button",{"data-t":x,onclick:()=>{tab=x;draw()}},x)));
  const close=()=>{ov.classList.remove("on");document.removeEventListener("keydown",esc);setTimeout(()=>ov.remove(),300)};
  const esc=e=>{if(e.key==="Escape")close()};
  const left=h("div",{class:"f-left"},view,h("div",{class:"f-t"},h("b",null,b.title),h("span",null,b.author||"")));
  const right=h("div",{class:"f-right"},tabs,body,h("button",{class:"link",onclick:()=>{close();setTimeout(()=>openForm(find(id)),120)}},"Modifier"));
  const ov=h("div",{id:"fiche",class:"fiche",onclick:e=>{if(e.target===ov)close()}},
    h("button",{class:"ib tr",onclick:close,"aria-label":"Fermer"},h("span",{html:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'})),
    h("div",{class:"f-card"},left,right));
  document.body.append(ov);document.addEventListener("keydown",esc);draw();
  requestAnimationFrame(()=>ov.classList.add("on"));
}

/* ---------- Formulaire ---------- */
function openForm(book,opts={}){
  const edit=!!(book&&book.id);
  const f={title:book.title||"",author:book.author||"",pages:book.pages||"",genre:book.genre||"",status:book.status||"Lus",rating:book.rating||0,cover:book.cover||"",isbn:book.isbn||""};
  const inp=(k,ph,extra={})=>{const i=h("input",{type:"text",placeholder:ph,...extra});i.value=f[k];i.addEventListener("input",()=>{f[k]=i.value;check()});return i};
  const ti=inp("title","Titre"),au=inp("author","Auteur"),pa=inp("pages","0",{type:"number",inputmode:"numeric",min:"0"}),ge=inp("genre","Roman, Essai, BD…");
  const dup=h("div",{class:"note warn",style:"display:none"},"Ce titre est déjà dans ta bibliothèque.");
  const thumb=h("div",{class:"thumb"});
  const drawThumb=()=>thumb.replaceChildren(bookEl({title:f.title||"Titre",author:f.author,cover:f.cover},null));
  const file=h("input",{type:"file",accept:"image/*",style:"display:none",onchange:async()=>{const fl=file.files[0];if(!fl)return;try{f.cover=await resizeImage(fl);drawThumb();drawBtn()}catch{toast("Photo illisible, essaie une autre.")}file.value=""}});
  const coverBtns=h("div",{class:"grow"});
  const drawBtn=()=>coverBtns.replaceChildren(h("b",null,f.cover?"Couverture ajoutée":"Couverture"),h("span",null,f.cover?"Touche pour la remplacer par une photo":"Touche pour prendre une photo"));
  drawThumb();drawBtn();
  const findBtn=h("button",{class:"cell",onclick:async()=>{
    if(!f.title.trim()){toast("Saisis d'abord un titre.");return}
    findBtn.firstChild.textContent="Recherche en cours…";
    try{
      const q=[f.title,f.author].filter(Boolean).join(" ");
      const res=f.isbn?await lookup(f.isbn,true):await lookup(q,false);
      const url=await firstCover(res.flatMap(r=>r.covers));
      if(url){f.cover=url;drawThumb();drawBtn();toast("Couverture trouvée ✓")}else toast("Aucune couverture trouvée.");
    }catch{toast("Impossible de joindre le service de recherche.")}
    findBtn.firstChild.textContent="Trouver la couverture en ligne"}},h("span",{class:"grow",style:"color:var(--blue);font-weight:600"},"Trouver la couverture en ligne"));
  const stars=h("div",{class:"stars"});
  const drawStars=()=>stars.replaceChildren(...[1,2,3,4,5].map(n=>h("button",{type:"button","aria-label":n+" étoile"+(n>1?"s":""),class:f.rating>=n?"on":"",html:I.star,onclick:()=>{f.rating=f.rating===n?0:n;drawStars()}})));
  drawStars();
  const seg=h("div",{class:"seg glass",style:"width:100%"});
  const drawSeg=()=>seg.replaceChildren(...STATUTS.map(s=>h("button",{type:"button","aria-pressed":String(f.status===s),onclick:()=>{f.status=s;drawSeg()}},s)));
  drawSeg();
  let del=null;
  if(edit){del=h("button",{class:"cell red",onclick:()=>{
    if(del.dataset.ok!=="1"){del.dataset.ok="1";del.textContent="Appuie encore pour confirmer";return}
    state.books=state.books.filter(b=>b.id!==book.id);persist();render();closeSheet();toast("Livre supprimé")}},"Supprimer ce livre")}
  const S=sheet({title:edit?"Modifier":"Nouveau livre",left:{label:edit?"Retour":"Annuler",fn:()=>edit?openDetail(book.id):(opts.back?opts.back():closeSheet())},
    right:{label:edit?"OK":"Ajouter",disabled:!f.title.trim(),fn:()=>{if(!f.title.trim())return;saveBook(f,edit?book.id:null);closeSheet();toast(edit?"Modifications enregistrées":"Livre ajouté ✓")}},
    content:[dup,
      h("div",{class:"group"},h("button",{class:"cell",onclick:()=>file.click()},thumb,coverBtns,h("span",{class:"chev",html:I.cam}),file),findBtn),
      h("div",{class:"group"},h("label",{class:"cell"},h("span",{class:"k"},"Titre"),ti),h("label",{class:"cell"},h("span",{class:"k"},"Auteur"),au),h("label",{class:"cell"},h("span",{class:"k"},"Pages"),pa),h("label",{class:"cell"},h("span",{class:"k"},"Genre"),ge)),
      h("div",{class:"cap"},"Statut"),h("div",{class:"group",style:"padding:0;background:none;box-shadow:none"},seg),
      h("div",{class:"group"},h("div",{class:"cell static"},"Note",stars)),
      del?h("div",{class:"group"},del):null]});
  function check(){S.right.disabled=!f.title.trim();dup.style.display=(!edit&&f.title.trim()&&state.books.some(b=>fold(b.title)===fold(f.title)))?"block":"none";drawThumb()}
  check();
  if(opts.covers&&!f.cover)firstCover(opts.covers).then(u=>{if(u&&!f.cover&&document.body.contains(thumb)){f.cover=u;drawThumb();drawBtn()}});
}

/* ---------- Ajout ---------- */
function openAdd(){
  const q=h("input",{type:"search",placeholder:"Titre, auteur ou ISBN",enterkeyhint:"search",autocomplete:"off"});
  const go=()=>{const v=q.value.trim();if(!v)return;const d=v.replace(/\D/g,"");search(v,/^[\d\s-]+$/.test(v)&&d.length>=10?d:null)};
  q.addEventListener("keydown",e=>{if(e.key==="Enter")go()});
  const photo=h("input",{type:"file",accept:"image/*",capture:"environment",style:"display:none",onchange:()=>photo.files[0]&&scanPhoto(photo.files[0])});
  sheet({title:"Ajouter un livre",left:{label:"Annuler",fn:closeSheet},content:[
    h("label",{class:"search glass",style:"margin:0 0 18px"},h("span",{html:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'}),q),
    h("button",{class:"btn",style:"margin-bottom:22px",onclick:go},"Rechercher"),
    h("div",{class:"group"},
      h("button",{class:"cell",onclick:openScanner},h("span",{class:"ic",style:"background:var(--blue)",html:I.bar}),h("span",{class:"grow"},h("b",null,"Scanner un code-barres"),h("span",null,"Vise le code-barres au dos du livre")),h("span",{class:"chev",html:I.chev})),
      h("button",{class:"cell",onclick:()=>photo.click()},h("span",{class:"ic",style:"background:var(--green)",html:I.cam}),h("span",{class:"grow"},h("b",null,"Scanner depuis une photo"),h("span",null,"Si le scan en direct ne marche pas")),h("span",{class:"chev",html:I.chev}),photo),
      h("button",{class:"cell",onclick:()=>openForm({},{back:openAdd})},h("span",{class:"ic",style:"background:var(--orange)",html:I.pen}),h("span",{class:"grow"},h("b",null,"Saisir à la main"),h("span",null,"Titre, auteur, pages, genre")),h("span",{class:"chev",html:I.chev})))]});
}
function busy(msg){sheet({title:"Ajouter un livre",left:{label:"Annuler",fn:closeSheet},content:h("div",{class:"busy"},h("div",{class:"spin"}),msg)})}
function fail(msg,query){sheet({title:"Ajouter un livre",left:{label:"Retour",fn:openAdd},content:[h("div",{class:"note warn"},msg),
  h("button",{class:"btn",onclick:()=>openForm(query&&!/^\d+$/.test(query)?{title:query}:{},{back:openAdd})},"Saisir à la main")]})}

async function search(query,isbn){
  busy(isbn?"Recherche de l'ISBN "+isbn+"…":"Recherche en cours…");
  try{
    const res=await lookup(isbn||query,!!isbn);
    if(!res.length)return fail(isbn?"Aucun livre trouvé pour l'ISBN "+isbn+". Essaie avec le titre.":"Aucun résultat. Essaie avec le titre et l'auteur, ou saisis le livre à la main.",isbn?"":query);
    sheet({title:"Résultats",left:{label:"Retour",fn:openAdd},content:[
      h("div",{class:"cap"},"Touche le bon livre"),
      h("div",{class:"group"},res.map(c=>h("button",{class:"cell",onclick:()=>openForm({title:c.title,author:c.author,pages:c.pages,genre:c.genre,isbn:c.isbn},{back:()=>search(query,isbn),covers:c.covers})},
        h("span",{class:"grow"},h("b",null,c.title),h("span",null,[c.author,c.pages?c.pages+" pages":"",c.genre].filter(Boolean).join(" · "))),h("span",{class:"chev",html:I.chev})))),
      h("button",{class:"linkbtn",onclick:()=>openForm(isbn?{}:{title:query},{back:openAdd})},"Aucun ne correspond ? Saisir à la main")]});
  }catch{fail("Impossible de joindre Google Books et Open Library. Vérifie ta connexion.",isbn?"":query)}
}

/* ---------- Scan code-barres ---------- */
let zx;
const loadZX=()=>zx||(zx=new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";s.onload=ok;s.onerror=()=>{zx=null;ko(new Error("zxing"))};document.head.append(s)}));
const validIsbn=c=>{const d=String(c||"").replace(/\D/g,"");return(/^97[89]\d{10}$/.test(d)||/^\d{9}[\dX]$/.test(d)||d.length===10)?d:""};
async function openScanner(){
  const video=h("video",{playsinline:true,muted:true,autoplay:true});
  let stream,stopped=false,reader;
  const stop=()=>{stopped=true;try{reader&&reader.reset()}catch{}if(stream)stream.getTracks().forEach(t=>t.stop())};
  sheet({title:"Scanner",left:{label:"Retour",fn:openAdd},content:[
    h("div",{class:"cam"},video,h("div",{class:"frame"}),h("div",{class:"line"}),h("p",null,"Place le code-barres dans le cadre")),
    h("button",{class:"linkbtn",onclick:()=>openForm({},{back:openAdd})},"Saisir à la main")]});
  onLeave=stop;
  const found=code=>{const isbn=validIsbn(code);if(!isbn||stopped)return false;stop();onLeave=null;search("",isbn);return true};
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("nocam");
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});
    if(stopped){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream;await video.play().catch(()=>{});
    if("BarcodeDetector"in window){
      const det=new BarcodeDetector({formats:["ean_13","ean_8","upc_a"]});
      const tick=async()=>{if(stopped)return;try{const r=await det.detect(video);for(const x of r)if(found(x.rawValue))return}catch{}setTimeout(tick,180)};
      tick();
    }else{
      await loadZX();
      const hints=new Map();hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8,ZXing.BarcodeFormat.UPC_A]);hints.set(ZXing.DecodeHintType.TRY_HARDER,true);
      reader=new ZXing.BrowserMultiFormatReader(hints,150);
      reader.decodeFromVideoElement(video,(res)=>{if(res)found(res.getText())});
    }
  }catch(e){
    stop();onLeave=null;
    fail(e&&e.name==="NotAllowedError"?"L'accès à la caméra est refusé. Autorise-le dans les réglages du navigateur, ou utilise « Scanner depuis une photo ».":"Impossible d'utiliser la caméra ici. Utilise « Scanner depuis une photo » ou cherche par titre.");
  }
}
async function scanPhoto(file){
  busy("Lecture du code-barres…");
  try{
    const bmp=await createImageBitmap(file);
    const sc=Math.min(1,1600/Math.max(bmp.width,bmp.height));
    const c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
    c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    let code="";
    if("BarcodeDetector"in window){try{const r=await new BarcodeDetector({formats:["ean_13","ean_8","upc_a"]}).detect(c);if(r[0])code=r[0].rawValue}catch{}}
    if(!code){
      await loadZX();
      const hints=new Map();hints.set(ZXing.DecodeHintType.TRY_HARDER,true);
      const blob=await new Promise(r=>c.toBlob(r,"image/png"));const url=URL.createObjectURL(blob);
      try{code=(await new ZXing.BrowserMultiFormatReader(hints).decodeFromImageUrl(url)).getText()}finally{URL.revokeObjectURL(url)}
    }
    const isbn=validIsbn(code);
    if(!isbn)return fail("Ce code ne ressemble pas à un ISBN. Scanne le code-barres qui commence par 978 ou 979.");
    search("",isbn);
  }catch{fail("Je n'ai pas réussi à lire le code-barres. Rapproche-toi, évite les reflets, ou cherche par titre.")}
}

/* ---------- Réglages : synchronisation + sauvegarde ---------- */
let menuOpen=false;
const SYNC_MSG={"auth/invalid-credential":"E-mail ou mot de passe incorrect.","auth/wrong-password":"E-mail ou mot de passe incorrect.","auth/user-not-found":"Aucun compte avec cet e-mail.","auth/email-already-in-use":"Un compte existe déjà avec cet e-mail.","auth/weak-password":"Mot de passe trop court (6 caractères minimum).","auth/invalid-email":"Adresse e-mail invalide.","auth/network-request-failed":"Pas de connexion internet.","auth/too-many-requests":"Trop d'essais, réessaie plus tard.","auth/operation-not-allowed":"La création de compte est désactivée dans Firebase."};
function updateDot(){const S=window.Sync;$("#actBtn").classList.toggle("dot",!!(S&&S.status==="ok"))}
function syncGroup(){
  const S=window.Sync;
  if(!window.FIREBASE_CONFIG)return[h("div",{class:"cap"},"Synchronisation"),h("div",{class:"note"},"Non configurée. Ajoute ta configuration Firebase dans config.js pour synchroniser tes appareils (voir le README).")];
  if(!S||S.status==="unreachable")return[h("div",{class:"cap"},"Synchronisation"),h("div",{class:"note warn"},"Service Firebase injoignable pour le moment.")];
  if(S.status==="signedout"||S.status==="off"||!S.user){
    const em=h("input",{type:"email",placeholder:"E-mail",autocomplete:"email",autocapitalize:"off"}),pw=h("input",{type:"password",placeholder:"Mot de passe",autocomplete:"current-password"});
    const msg=h("div",{class:"foot",style:"color:var(--red);display:none"});
    const run=async fn=>{msg.style.display="none";if(!em.value.trim()||!pw.value){msg.textContent="Saisis ton e-mail et ton mot de passe.";msg.style.display="block";return}
      try{await fn(em.value.trim(),pw.value)}catch(e){msg.textContent=SYNC_MSG[e&&e.code]||"Connexion impossible.";msg.style.display="block"}};
    return[h("div",{class:"cap"},"Synchronisation"),
      h("div",{class:"group"},h("label",{class:"cell"},h("span",{class:"k"},"E-mail"),em),h("label",{class:"cell"},h("span",{class:"k"},"Mot de passe"),pw)),msg,
      h("div",{style:"display:grid;gap:10px;margin:0 0 22px"},h("button",{class:"btn",onclick:()=>run(S.signIn)},"Se connecter"),h("button",{class:"linkbtn",onclick:()=>run(S.signUp)},"Créer le compte"))];
  }
  const label={ok:"Synchronisé",syncing:"Synchronisation…",offline:"Hors ligne : les changements partiront au retour du réseau",error:S.error||"Erreur"}[S.status]||"";
  return[h("div",{class:"cap"},"Synchronisation"),h("div",{class:"group"},
    h("div",{class:"cell static"},h("span",{class:"grow"},h("b",null,S.user.email),h("span",null,label))),
    h("button",{class:"cell red",onclick:()=>S.signOut()},"Se déconnecter"))];
}
function openMenu(){
  const imp=h("input",{type:"file",accept:"application/json,.json",style:"display:none",onchange:async()=>{
    const fl=imp.files[0];if(!fl)return;
    try{const arr=JSON.parse(await fl.text());if(!Array.isArray(arr)||!arr.every(x=>x&&typeof x.title==="string"))throw 0;
      state.books=arr.map(x=>({id:x.id||uid(),title:x.title,author:x.author||"",pages:+x.pages||0,status:STATUTS.includes(x.status)?x.status:"À lire",rating:+x.rating||0,added:x.added||"",rank:+x.rank||0,genre:x.genre||"",isbn:x.isbn||"",cover:x.cover||""}));
      persist();render();closeSheet();toast(state.books.length+" livres importés")}catch{toast("Fichier invalide.")}}});
  sheet({title:"Réglages",left:{label:"Fermer",fn:closeSheet},content:[
    ...themeGroup(),
    ...syncGroup(),
    h("div",{class:"group"},h("button",{class:"cell",onclick:()=>{closeSheet();checkFirebase()}},
      h("span",{class:"grow"},h("b",null,"Vérifier ce qui est dans Firebase"),h("span",null,"Relit la base sur le serveur")))),
    h("div",{class:"cap"},"Couvertures"),
    h("div",{class:"group"},h("button",{class:"cell",onclick:async e=>{const el=e.currentTarget.querySelector("span.grow span");el.textContent="Recherche en cours…";const n=await backfillCovers(true);el.textContent=(n===undefined?"Déjà en cours ou hors ligne":n+" couverture"+(n>1?"s":"")+" trouvée"+(n>1?"s":""))}},
      h("span",{class:"grow"},h("b",null,"Enregistrer / rechercher les couvertures"),h("span",null,"Les garde compactes dans Firebase")))),
    h("div",{class:"cap"},"Sauvegarde"),
    h("div",{class:"group"},h("button",{class:"cell",onclick:()=>{closeSheet();restoreSeed()}},
      h("span",{class:"grow"},h("b",null,"Restaurer et enregistrer mes livres"),h("span",null,"Ajoute ceux qui manquent et les envoie dans Firebase")))),
    h("div",{class:"group"},
      h("button",{class:"cell",onclick:()=>{
        const blob=new Blob([JSON.stringify(state.books,null,1)],{type:"application/json"});
        const a=h("a",{href:URL.createObjectURL(blob),download:"bibliotheque-"+new Date().toLocaleDateString("sv-SE")+".json"});document.body.append(a);a.click();a.remove();toast("Export prêt")}},
        h("span",{class:"ic",style:"background:var(--blue)",html:I.down}),h("span",{class:"grow"},h("b",null,"Exporter ma bibliothèque"),h("span",null,"Fichier JSON"))),
      h("button",{class:"cell",onclick:()=>imp.click()},h("span",{class:"ic",style:"background:var(--orange)",html:I.up}),h("span",{class:"grow"},h("b",null,"Importer une sauvegarde"),h("span",null,"Remplace la bibliothèque actuelle")),imp))]});
  menuOpen=true;
}

/* ---------- Thème ---------- */
function applyTheme(t){
  const d=document.documentElement;
  if(t==="dark"||t==="light")d.dataset.theme=t;else delete d.dataset.theme;
  try{t==="dark"||t==="light"?localStorage.setItem("biblio.theme",t):localStorage.removeItem("biblio.theme")}catch{}
  const dk=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
  const m=document.getElementById("tc");if(m)m.content=dk?"#000000":"#ffffff";
}
function themeGroup(){
  const cur=document.documentElement.dataset.theme||"auto";
  const btns=[["auto","Auto"],["light","Clair"],["dark","Sombre"]].map(([v,l])=>h("button",{"aria-pressed":String(v===cur),onclick:()=>{
    applyTheme(v==="auto"?"":v);btns.forEach(b=>b.setAttribute("aria-pressed","false"));btns.find(b=>b.dataset.v===v).setAttribute("aria-pressed","true")},"data-v":v},l));
  return [h("div",{class:"cap"},"Apparence"),h("div",{class:"seg"},...btns),h("p",{class:"foot"},"Auto suit le réglage du téléphone.")];
}

/* ---------- Recherche dans la bibliothèque ---------- */
function openSearch(){
  if(document.getElementById("srch"))return;
  const q=h("input",{type:"search",placeholder:"Rechercher un livre",autocomplete:"off",enterkeyhint:"search"});
  const list=h("div",{class:"sr-list"});
  const close=()=>{ov.classList.remove("on");document.removeEventListener("keydown",esc);setTimeout(()=>ov.remove(),300)};
  const esc=e=>{if(e.key==="Escape")close()};
  const draw=()=>{const t=fold(q.value);
    const res=t?sorted().filter(b=>fold(b.title).includes(t)||fold(b.author).includes(t)||fold(b.genre).includes(t)).slice(0,50):[];
    list.replaceChildren(...(t&&!res.length?[h("p",{class:"sr-none"},"Aucun résultat")]:res.map(b=>
      h("button",{class:"sr-item",onclick:()=>{close();openDetail(b.id)}},
        h("b",null,b.title),h("span",null,[b.author,b.status].filter(Boolean).join(" · "))))))};
  q.addEventListener("input",draw);
  const ov=h("div",{id:"srch",class:"srch",onclick:e=>{if(e.target===ov||e.target===list)close()}},
    h("div",{class:"sr-top"},
      h("label",{class:"sr-bar"},h("span",{html:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'}),q),
      h("button",{class:"sr-x",onclick:close},"Annuler")),
    list);
  document.body.append(ov);document.addEventListener("keydown",esc);
  requestAnimationFrame(()=>{ov.classList.add("on");q.focus()});
}

/* ---------- Couvertures compactes : stockées dans la bibliothèque (donc dans Firebase) ---------- */
const isData=s=>(s||"").startsWith("data:");
function loadImg(url){return new Promise((ok,ko)=>{const i=new Image();i.crossOrigin="anonymous";i.referrerPolicy="no-referrer";
  const t=setTimeout(ko,9000);i.onload=()=>{clearTimeout(t);i.naturalWidth>2?ok(i):ko()};i.onerror=()=>{clearTimeout(t);ko()};i.src=url})}
async function toData(url,max=340){
  if(!url)return"";if(isData(url))return url;
  const bare=url.replace(/^https?:\/\//,"");
  for(const u of [url,"https://images.weserv.nl/?url="+encodeURIComponent(bare)+"&w="+max+"&output=jpg&q=78"]){
    try{const i=await loadImg(u),s=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight));
      const c=document.createElement("canvas");c.width=Math.round(i.naturalWidth*s);c.height=Math.round(i.naturalHeight*s);
      c.getContext("2d").drawImage(i,0,0,c.width,c.height);
      const d=c.toDataURL("image/jpeg",.78);if(d.length>1500&&d.length<200000)return d}catch{}}
  return""}
let covBusy=false,covAgain=false;
async function backfillCovers(force){
  if(covBusy){covAgain=true;return}if(!navigator.onLine)return;covBusy=true;
  let tried={};try{tried=JSON.parse(localStorage.getItem("biblio.covtry")||"{}")}catch{}
  const WEEK=6048e5;let n=0,sinceSave=0;
  const save=()=>{try{localStorage.setItem("biblio.covtry",JSON.stringify(tried))}catch{}};
  for(const b of state.books.slice()){
    if(isData(b.cover))continue;
    if(!force&&tried[b.id]&&Date.now()-tried[b.id]<WEEK)continue;
    let d=await toData(b.cover);
    if(!d){
      try{
        const isbn=(b.isbn||"").replace(/\D/g,"");let res=[];
        if(isbn)res=await lookup(isbn,true).catch(()=>[]);
        if(!res.length)res=await lookup((b.title+" "+(b.author||"")).trim(),false).catch(()=>[]);
        const t=fold(b.title);res=res.filter(r=>fold(r.title).includes(t)||t.includes(fold(r.title)));
        const cands=[...(isbn?[`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`]:[]),...res.flatMap(r=>r.covers)].filter(Boolean);
        for(const c of cands){d=await toData(c);if(d)break}
      }catch{}
    }
    tried[b.id]=Date.now();save();
    if(d){b.cover=d;n++;sinceSave++;if(sinceSave>=5){sinceSave=0;persist();render()}}
    await new Promise(r=>setTimeout(r,120));
  }
  if(n){persist();render()}
  covBusy=false;
  if(covAgain){covAgain=false;backfillCovers(false)}
  return n}

/* ---------- Démarrage ---------- */
$("#filterBtn").addEventListener("click",filterPop);
$("#actBtn").addEventListener("click",actionPop);
$("#cap3").addEventListener("click",()=>{const b=CR.items[crNear()];if(b)openDetail(b.b.id)});
init();render();updateDot();setTimeout(()=>backfillCovers(false),1500);
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
