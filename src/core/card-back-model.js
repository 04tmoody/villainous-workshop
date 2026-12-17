// Card backs are additive to the original version-1 portable manifest.
function defaultBacks(){return {villain:{layers:[],colors:null,ornament:null},fate:{layers:[],colors:null,ornament:null,independent:false,initialized:false}}}
function normalizeBacks(src,asset,normalizeOrnament,shared,p){
 const out=defaultBacks(),number=(v,min,max,fallback)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):fallback;
 for(const deck of deckIds(p)){
  if(!out[deck])out[deck]=extraBack();const b=src?.[deck];if(!b||typeof b!=='object')continue;const d=out[deck],ids=new Set();
  if(b.colors&&typeof b.colors==='object')d.colors={bg:color(b.colors.bg,deckMode(deck,p)==='fate'?'#ffffff':shared.bg),gold:color(b.colors.gold,shared.gold),ink:color(b.colors.ink,shared.gold)};
  d.ornament=normalizeOrnament(b.ornament,true);
  if(deck!=='villain'){d.independent=!!b.independent;d.initialized=!!b.initialized||d.independent||!!b.layers?.length}
  if(Array.isArray(b.layers))for(const l of b.layers){
   if(!l||!asset(l.asset))continue;
   const id=typeof l.id==='string'&&l.id.length<=100&&l.id.length&&!ids.has(l.id)?l.id:uid();ids.add(id);
   d.layers.push({id,asset:asset(l.asset),name:textField(l.name,'Artwork',100),x:number(l.x,-750,1500,375),y:number(l.y,-1050,2100,511),size:number(l.size,5,1800,220),angle:number(l.angle,-180,180,0),flipX:!!l.flipX,flipY:!!l.flipY,symmetry:l.symmetry==='lr'||l.symmetry==='both'?'lr':'none',strokeMode:l.strokeMode==='original'?'original':'match',strokeAdjust:number(l.strokeAdjust,-4,4,0),hidden:!!l.hidden,locked:!!l.locked})
  }
 }
 return out;
}
