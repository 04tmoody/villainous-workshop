// Fixed card dimensions and safe artwork region, derived from the provided
// blank PSD's double frame and name position at 750 × 1050 output resolution.
const BACK_ART={x:38,y:38,w:674,h:938},BACK_CX=375,BACK_CY=507;
const BACK_BORDER={left:23,right:727,top:23,bottom:1016,inner:10.5,stroke:2};
const backCanvas=$('backCanvas');
let backDeck='villain',backSelected=null,backDrag=null,backListDrag=null,backUploadFull=false,backUploadEpoch=0,backRenderPending=false,backUndoStack=[],backRedoStack=[],backHistoryGroup=null;
const backStrokeCache=new Map(),backTintCache=new Map(),backThumbnailCache=new WeakMap();
function backComposition(deck=backDeck){return deck!=='villain'&&project.backs[deck]?.independent?deck:'villain'}
function backLayers(deck=backDeck){return project.backs[backComposition(deck)].layers}
function selectedBackLayer(){return backLayers().find(l=>l.id===backSelected)}
function backColors(deck){const co=effectiveColors(deck),gold=co.gold;return {...{bg:deckMode(deck)==='fate'?'#ffffff':co.bg,gold,ink:gold},...(project.backs[deck].colors||{})}}
function backOrnament(deck){return project.backs[deck].ornament||effectiveOrnament(deck)}
function backFitSize(mask){return Math.min(BACK_ART.w/mask.width,BACK_ART.h/mask.height)*Math.max(mask.width,mask.height)}
function backLayerDimensions(l){const mask=maskFor(l.asset);if(!mask)return null;const scale=l.size/Math.max(mask.width,mask.height);return {mask,w:mask.width*scale,h:mask.height*scale}}
function backLayerCopies(l){return l.symmetry==='lr'?[[1,1],[-1,1]]:[[1,1]]}
function backReflect(l,pair){return {x:BACK_CX+(l.x-BACK_CX)*pair[0],y:BACK_CY+(l.y-BACK_CY)*pair[1],sx:pair[0],sy:pair[1]}}
function backStrokeKey(l,d){return l.asset+'|'+Math.max(1,Math.round(d.w))+'|'+Math.max(1,Math.round(d.h))+'|'+l.strokeMode+'|'+l.strokeAdjust}
function putBackCache(cache,key,value,limit){
 const pixels=v=>{const c=v.canvas||v;return c.width*c.height};
 let total=pixels(value);for(const v of cache.values())total+=pixels(v);
 while(cache.size&&(cache.size>=limit||total>12000000)){const oldest=cache.keys().next().value;total-=pixels(cache.get(oldest));cache.delete(oldest)}
 cache.set(key,value);return value
}
// Fractional-radius alpha morphology: interpolate two integer-radius circular
// max/min filters, preserving the original antialiased alpha mask.
function backMorph(alpha,w,h,radius,dilate){
 const r=Math.abs(radius);if(r<.001)return alpha;const lo=Math.floor(r),hi=Math.ceil(r),f=r-lo;
 function pass(n){
  if(!n)return alpha;
  const offsets=[];for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)if(x*x+y*y<=n*n+.1)offsets.push([x,y]);
  const dest=new Uint8ClampedArray(alpha.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let v=dilate?0:255;
   for(const [ox,oy] of offsets){const xx=x+ox,yy=y+oy,a=xx<0||xx>=w||yy<0||yy>=h?0:alpha[yy*w+xx];v=dilate?Math.max(v,a):Math.min(v,a);if(v===(dilate?255:0))break}
   dest[y*w+x]=v
  }
  return dest;
 }
 const a=pass(lo);if(hi===lo)return a;const b=pass(hi),result=new Uint8ClampedArray(a.length);
 for(let i=0;i<result.length;i++)result[i]=a[i]*(1-f)+b[i]*f;return result
}
function backStrokeMask(l,d){
 const key=backStrokeKey(l,d);if(backStrokeCache.has(key))return backStrokeCache.get(key);
 const w=Math.max(1,Math.round(d.w)),h=Math.max(1,Math.round(d.h)),pad=5,pw=w+2*pad,ph=h+2*pad;
 const source=smallCanvas(pw,ph),ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(d.mask,pad,pad,w,h);
 const data=ctx.getImageData(0,0,pw,ph),alpha=new Uint8ClampedArray(pw*ph);let area=0,perimeter=0;
 for(let i=0;i<alpha.length;i++){alpha[i]=data.data[i*4+3];area+=alpha[i]/255}
 // 2*area/perimeter is a useful line-weight estimate for long line art.
 // Diagonal strokes and filled silhouettes are inherently approximate.
 for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
  const i=y*pw+x,a=alpha[i]/255;
  if(x+1<pw)perimeter+=Math.abs(a-alpha[i+1]/255);
  if(y+1<ph)perimeter+=Math.abs(a-alpha[i+pw]/255)
 }
 const estimate=perimeter>0?2*area/perimeter:0;
 const isLineArt=estimate>0&&estimate<=7;
 const auto=l.strokeMode==='match'&&isLineArt?Math.max(-2,Math.min(2,BACK_BORDER.stroke-estimate)):0;
 let delta=Math.max(-6,Math.min(6,auto+l.strokeAdjust));
 let processed=backMorph(alpha,pw,ph,Math.abs(delta)/2,delta>=0);
 // Do not let automatic thinning completely erase tiny/fragile images.
 if(delta<0&&l.strokeMode==='match'&&l.strokeAdjust===0){let remaining=0;for(const a of processed)remaining+=a/255;if(remaining<area*.3){processed=alpha;delta=0}}
 for(let i=0;i<processed.length;i++){data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=255;data.data[i*4+3]=processed[i]}
 ctx.putImageData(data,0,0);return putBackCache(backStrokeCache,key,{canvas:source,pad,w,h,estimate,delta,isLineArt,key},28)
}
function backTintStroke(stroke,ink){const key=stroke.key+'|'+ink;if(backTintCache.has(key))return backTintCache.get(key);const c=smallCanvas(stroke.canvas.width,stroke.canvas.height),t=c.getContext('2d');t.drawImage(stroke.canvas,0,0);t.globalCompositeOperation='source-in';t.fillStyle=ink;t.fillRect(0,0,c.width,c.height);return putBackCache(backTintCache,key,c,28)}
function backDrawArtwork(ctx,l,ink){
 if(l.hidden)return;const d=backLayerDimensions(l);if(!d)return;
 const stroke=backStrokeMask(l,d),im=backTintStroke(stroke,ink),pad=stroke.pad;
 for(const pair of backLayerCopies(l)){
  const r=backReflect(l,pair);ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.sx,r.sy);ctx.rotate(l.angle*Math.PI/180);ctx.scale(l.flipX?-1:1,l.flipY?-1:1);
  ctx.drawImage(im,-d.w/2-pad,-d.h/2-pad,d.w+2*pad,d.h+2*pad);ctx.restore()
 }
}
function backNameMetrics(ctx,name,maxWidth=604){
 const chars=Array.from((name.trim()||'Villain name').toUpperCase());let size=30,tracking=2.5;
 function width(){ctx.font=fontSpec(size,titleFont);return chars.reduce((n,ch)=>n+ctx.measureText(ch).width,0)+Math.max(0,chars.length-1)*tracking}
 let w=width();while(w>maxWidth&&size>1){size--;tracking=Math.min(2.5,size/12);w=width()}
 return {chars,size,tracking,w}
}
function backDrawFrame(ctx,deck,co,name){
 const {left,right,top,bottom,inner,stroke}=BACK_BORDER,o=backOrnament(deck),mask=o.ornamentMode==='custom'?maskFor(o.asset):presetOrnament(o.ornamentMode);
 const reserve=mask?Math.max(Number(o.ornamentSize)+Number(o.ornamentInset),o.autoOrnamentTrim?0:Number(o.ornamentCutH))+18:24;
 const metrics=backNameMetrics(ctx,name,Math.min(604,right-left-2*reserve-30)),gap=Math.min(330,metrics.w/2+15);
 const frame=smallCanvas(W,H),t=frame.getContext('2d');t.strokeStyle=co.gold;t.lineWidth=stroke;t.lineJoin='miter';t.lineCap='butt';
 for(const inset of [0,inner]){
  const x1=left+inset,x2=right-inset,y1=top+inset,y2=bottom-inset;
  t.beginPath();t.moveTo(BACK_CX-gap,y2);t.lineTo(x1,y2);t.lineTo(x1,y1);t.lineTo(x2,y1);t.lineTo(x2,y2);t.lineTo(BACK_CX+gap,y2);t.stroke()
 }
 t.beginPath();t.moveTo(BACK_CX-gap,bottom-inner);t.lineTo(BACK_CX-gap,bottom);t.moveTo(BACK_CX+gap,bottom-inner);t.lineTo(BACK_CX+gap,bottom);t.stroke();
 if(mask){
  const scale=Number(o.ornamentSize)/Math.max(mask.width,mask.height),w=mask.width*scale,h=mask.height*scale,inset=Number(o.ornamentInset),rot=o.ornamentOrientation==='rotate';
  const ht=o.autoOrnamentTrim?Math.max(0,w+inset-1):Number(o.ornamentCutH),vt=o.autoOrnamentTrim?Math.max(0,h+inset-1):Number(o.ornamentCutV);
  const settings={hTrim:ht,vTrim:vt,innerH:o.separateInnerTrim&&!o.autoOrnamentTrim?Number(o.ornamentInnerCutH):ht,innerV:o.separateInnerTrim&&!o.autoOrnamentTrim?Number(o.ornamentInnerCutV):vt};
  const corners=[{x:left,y:top,sx:1,sy:1,transpose:false},{x:right,y:top,sx:-1,sy:1,transpose:rot},{x:right,y:bottom,sx:-1,sy:-1,transpose:false},{x:left,y:bottom,sx:1,sy:-1,transpose:rot}];
  for(const c of corners)eraseCornerBorder(t,c,settings);ctx.drawImage(frame,0,0);
  const tinted=realmTintMask(mask,co.gold);for(const c of corners){ctx.save();cornerTransform(ctx,c);if(c.transpose)ctx.transform(0,1,1,0,0,0);ctx.drawImage(tinted,inset,inset,w,h);ctx.restore()}
 }else ctx.drawImage(frame,0,0);
 ctx.save();ctx.font=fontSpec(metrics.size,titleFont);ctx.fillStyle=co.ink;ctx.textAlign='left';ctx.textBaseline='middle';
 let x=BACK_CX-metrics.w/2;for(const ch of metrics.chars){ctx.fillText(ch,x,bottom-inner/2);x+=ctx.measureText(ch).width+metrics.tracking}ctx.restore()
}
function renderCardBack(deck,target=backCanvas){
 if(target.width!==W)target.width=W;if(target.height!==H)target.height=H;const ctx=target.getContext('2d'),co=backColors(deck);
 ctx.clearRect(0,0,W,H);
 if(!printRenderOptions?.transparent){ctx.fillStyle=co.bg;ctx.fillRect(0,0,W,H);
  ctx.save();const texture=deckMode(deck)==='fate'?layers.cardBackFate:layers.cardBackTexture;
  if(texture){ctx.globalCompositeOperation=deckMode(deck)==='fate'?'multiply':'soft-light';ctx.globalAlpha=.92;ctx.drawImage(texture,0,0,W,H)}ctx.restore();
 }
 ctx.save();ctx.beginPath();ctx.rect(BACK_ART.x,BACK_ART.y,BACK_ART.w,BACK_ART.h);ctx.clip();for(const l of backLayers(deck))backDrawArtwork(ctx,l,co.gold);ctx.restore();
 backDrawFrame(ctx,deck,co,project.name);return target
}
