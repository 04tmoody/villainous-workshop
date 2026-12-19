// The workshop uses the original canvas renderer above, with a project-backed state model.
const PALETTES={brown:['#874824','#e3b76d','#f2ce8b'],purple:['#432b59','#bba4dc','#eee0ff'],green:['#284c36','#b7c789','#e5eac6'],blue:['#233b60','#a6c7de','#e3efff'],red:['#702c37','#e3b383','#ffe2bc']};
const BUILTIN_DECKS=['villain','fate'],BUILTIN_DECK_NAMES={villain:'Villain Deck',fate:'Fate Deck'};
const ORNAMENT_KEYS=['ornamentMode','ornamentOrientation','ornamentSize','ornamentInset','ornamentCutH','ornamentCutV','ornamentInnerCutH','ornamentInnerCutV'];
const ORNAMENT_FLAGS=['autoOrnamentTrim','separateInnerTrim'];
const CARD_KEYS=['name','type','secondaryType','cost','strength','rules','zoom','x','y'];
const copy=x=>JSON.parse(JSON.stringify(x));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const bounded=(v,min,max,fallback=min)=>Number.isFinite(+v)?Math.min(max,Math.max(min,Math.round(+v))):fallback;
const boundedDecimal=(v,min,max,fallback=min)=>Number.isFinite(+v)?Math.min(max,Math.max(min,+v)):fallback;
const color=(v,fallback)=>validColor(v)?v:fallback;
const textField=(v,fallback='',max=10000)=>typeof v==='string'?v.slice(0,max):fallback;
const defaultOrnament=()=>({ornamentMode:'none',ornamentOrientation:'mirror',ornamentSize:'96',ornamentInset:'-1',ornamentCutH:'0',ornamentCutV:'0',ornamentInnerCutH:'0',ornamentInnerCutV:'0',autoOrnamentTrim:true,separateInnerTrim:false,asset:null});
const defaultTypography=()=>({titleFontSize:'54',titleLineSpacing:'0.95',titleVerticalOffset:'0',abilityFontSize:'43',abilityLineSpacing:'1.23',abilityVerticalOffset:'0'});
const defaultCard=(deck,p=project)=>({id:uid(),name:'Card Name',quantity:1,type:deckMode(deck,p)==='fate'?'Hero':'Ally',secondaryType:'',cost:deckMode(deck,p)==='fate'?'':'2',strength:'2',rules:'',autoHighlight:true,zoom:'1',x:'0',y:'0',art:null,colors:null,ornament:null,typography:defaultTypography()});
function newProjectData(){return {format:'villain-workshop',version:1,id:uid(),name:'Untitled villain',settings:{colors:{bg:PALETTES.brown[0],gold:PALETTES.brown[1],villainInk:PALETTES.brown[2],fateInk:'#000000',preset:'brown'},ornament:defaultOrnament(),types:[],actions:[],allowDoubleCardTypes:false},decks:{villain:baseDeck('Villain Deck','villain',30),fate:baseDeck('Fate Deck','fate',15)},realm:defaultRealm(),backs:defaultBacks(),tiles:[],tileTemplates:[],assets:{}}}
let project=newProjectData(),page='home',currentDeck='villain',currentCardId=null,editorKind=null,editorEpoch=0,loading=false,ready=false,changed=false,saveTimer=null,toastTimer=null,renderGeneration=0;
const assetCache=new Map(),maskCache=new Map(),maskIds=new WeakMap(),assetIndex=new Map(),emptyArt=new Image();
let editRevision=0,recoveryPending=false,recoveryAvailable=true;
const cardById=(deck,id)=>project.decks[deck].cards.find(c=>c.id===id);
const currentCard=()=>cardById(currentDeck,currentCardId);
function safeName(s,fallback='card'){return (String(s||'').trim().replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,80)||fallback)}
function labelCard(card){return card.name.trim()||'Untitled card'}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function busy(title,msg=''){$('busyTitle').textContent=title;$('busyMessage').textContent=msg;$('busyOverlay').hidden=false;loading=true}
function endBusy(){$('busyOverlay').hidden=true;loading=false}
function reportError(err){console.error(err);toast(err?.message||String(err))}
function setStatus(msg){$('saveStatus').textContent=msg}
function newButton(label,cls,fn){const b=element('button',cls,label);b.type='button';b.addEventListener('click',fn);return b}
