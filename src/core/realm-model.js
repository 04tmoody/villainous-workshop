// Realm data is additive to the version-1 archive format. Earlier projects get
// a default blank Realm on load. The canvas keeps the PSD's fixed dimensions.
function defaultRealmLocation(i){return {id:uid(),name:'Location '+(i+1),subtitle:'',locked:false,art:null,zoom:'1',x:'0',y:'0',upper:[],lower:[]}}
function defaultRealm(){return {portrait:{art:null,zoom:'1',x:'0',y:'0'},objective:'',upperLabel:'',lowerLabel:'',back:{quote:''},colors:null,ornament:null,upperBackground:{color:'#000000',opacity:30},locations:Array.from({length:4},(_,i)=>defaultRealmLocation(i))}}
function normalizeRealm(src,asset,normalizeOrnament,shared){
 const r=defaultRealm();if(!src||typeof src!=='object')return r;
 const art=(s={})=>({art:asset(s?.art),zoom:String(Number.isFinite(+s?.zoom)?Math.min(4,Math.max(1,+s.zoom)):1),x:String(bounded(s?.x,-100,100,0)),y:String(bounded(s?.y,-100,100,0))});
 r.back={quote:textField(src.back?.quote,'',2000)};r.portrait=art(src.portrait);r.objective=textField(src.objective,'',2000);r.upperLabel=textField(src.upperLabel,'',120);r.lowerLabel=textField(src.lowerLabel,'',120);
 if(src.colors&&typeof src.colors==='object')r.colors={bg:color(src.colors.bg,shared.bg),gold:color(src.colors.gold,shared.gold),ink:color(src.colors.ink,shared.villainInk)};
 r.ornament=normalizeOrnament(src.ornament,true);
 for(const key of ['upperBackground']){const v=src[key];if(v&&typeof v==='object')r[key]={color:color(v.color,'#000000'),opacity:bounded(v.opacity,0,100,r[key].opacity)}}
 if(Array.isArray(src.locations)&&src.locations.length){
  const ids=new Set();r.locations=src.locations.slice(0,8).map((s,i)=>{
   s=s&&typeof s==='object'?s:{};const l=defaultRealmLocation(i);
   if(typeof s.id==='string'&&s.id.length&&s.id.length<=100&&!ids.has(s.id))l.id=s.id;
   ids.add(l.id);Object.assign(l,art(s),{name:textField(s.name,l.name,160),subtitle:textField(s.subtitle,'',240),locked:!!s.locked});
   for(const k of ['upper','lower'])l[k]=(Array.isArray(s[k])?s[k]:[]).filter(a=>typeof a==='string'&&a.trim()&&a.length<=60).slice(0,512);
   return l;
  })
 }
 return r;
}
