const REALM_W=4500,REALM_H=1275,REALM_PORTRAIT_W=722,REALM_LOCATION_AREA=3732,REALM_ART_TOP=117,REALM_ART_H=886;
const realmCanvas=$('realmCanvas'),realmCtx=realmCanvas.getContext('2d');
let realmSelected='portrait',realmSide='front',realmRenderPending=false,realmDragId=null,realmUploadToken=0;
const realmData=()=>project.realm;
const selectedRealmLocation=()=>realmData().locations.find(l=>l.id===realmSelected);
const selectedRealmArt=()=>selectedRealmLocation()||realmData().portrait;
const realmPanelWidth=()=>REALM_LOCATION_AREA/realmData().locations.length;
function effectiveRealmColors(){const c=project.settings.colors;return realmData().colors||{bg:c.bg,gold:c.gold,ink:c.villainInk}}
function effectiveRealmOrnament(){return realmData().ornament||project.settings.ornament}
function realmFont(size,font=titleFont,bold=false){return fontSpec(size,font,bold)}
function realmText(ctx,t,x,y,w,size,ink,font=titleFont,bold=false){
 t=String(t||'');if(!t)return 0;ctx.save();ctx.font=realmFont(size,font,bold);
 const measure=ctx.measureText(t).width;if(measure>w)size=Math.max(1,size*w/measure);
 ctx.font=realmFont(size,font,bold);ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(t,x,y,w);ctx.restore();return size;
}
function realmWrappedObjective(ctx,text,x,top,w,h,ink){
 const source=String(text||'').trim();if(!source)return;
 let chosen=null;
 for(let size=42;size>=1;size--){
  ctx.font=realmFont(size,bodyFont);const lines=[];
  for(const paragraph of source.split(/\r?\n/)){
   let line='';
   for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
    const next=line?line+' '+word:word;
    if(line&&ctx.measureText(next).width>w){lines.push(line);line=word}else line=next;
   }
   lines.push(line);
  }
  const leading=size*1.17;chosen={lines,size,leading};
  if(lines.length*leading<=h&&lines.every(l=>ctx.measureText(l).width<=w))break;
 }
 const {lines,size,leading}=chosen;ctx.save();ctx.beginPath();ctx.rect(x-w/2,top,w,h);ctx.clip();
 const mid=top+h/2;lines.forEach((line,i)=>realmText(ctx,line,x,mid+(i-(lines.length-1)/2)*leading,w,size,ink,bodyFont));ctx.restore();
}
function realmRounded(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
function realmImageSize(im){return {w:im?.naturalWidth||im?.width||0,h:im?.naturalHeight||im?.height||0}}
function realmArtwork(ctx,art,x,y,w,h,round=0,label='Artwork'){
 ctx.save();if(printRenderOptions?.artwork===false){ctx.restore();return}if(round)realmRounded(ctx,x,y,w,h,round);else{ctx.beginPath();ctx.rect(x,y,w,h)}ctx.clip();
 const im=imageFor(art.art),sz=realmImageSize(im);
 if(sz.w&&sz.h){const scale=Math.max(w/sz.w,h/sz.h)*Number(art.zoom||1),iw=sz.w*scale,ih=sz.h*scale;ctx.drawImage(im,x+(w-iw)/2+(iw-w)/2*Number(art.x||0)/100,y+(h-ih)/2+(ih-h)/2*Number(art.y||0)/100,iw,ih)}
 else{const grd=ctx.createLinearGradient(x,y,x+w,y+h);grd.addColorStop(0,'#26343a');grd.addColorStop(1,'#4b5a50');ctx.fillStyle=grd;ctx.fillRect(x,y,w,h);ctx.strokeStyle='#d7ccaa44';ctx.lineWidth=2;ctx.strokeRect(x+18,y+18,Math.max(0,w-36),Math.max(0,h-36));realmText(ctx,label.toUpperCase(),x+w/2,y+h/2,Math.max(20,w-40),42,'#e1dac4',titleFont)}
 ctx.restore();
}
// Resize only the straight center of each template mask, retaining its original
// corners/gutters instead of stretching the border or artwork with the board.
function realmSlice(ctx,img,x,y,w,h,cap=120){
 if(!img)return;const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height,edge=Math.min(cap,sw/2,w/2);
 ctx.drawImage(img,0,0,edge,sh,x,y,edge,h);
 if(w>edge*2)ctx.drawImage(img,edge,0,sw-2*edge,sh,x+edge,y,w-2*edge,h);
 ctx.drawImage(img,sw-edge,0,edge,sh,x+w-edge,y,edge,h)
}
function realmTexture(ctx,rect){
 const im=layers.realmTexture;if(!im)return;
 ctx.save();ctx.beginPath();ctx.rect(...rect);ctx.clip();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.92;ctx.drawImage(im,0,0,REALM_W,REALM_H);ctx.restore()
}
const realmIconCache=new WeakMap();
function realmTintMask(mask,ink){if(!mask)return null;let cached=realmIconCache.get(mask);if(cached?.ink===ink)return cached.canvas;const {w,h}=realmImageSize(mask);if(!w||!h)return null;const canvas=smallCanvas(w,h),ctx=canvas.getContext('2d');ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=ink;ctx.fillRect(0,0,w,h);realmIconCache.set(mask,{ink,canvas});return canvas}
function realmActionSymbol(ctx,name,cx,cy,diameter,ink,background){
 if(printRenderOptions?.transparent){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;ctx.beginPath();ctx.arc(cx,cy,diameter/2+1,0,Math.PI*2);ctx.fill();ctx.restore()}
 if(background){ctx.save();ctx.globalAlpha=background.opacity/100;ctx.fillStyle=background.color;ctx.beginPath();ctx.arc(cx,cy,diameter/2,0,Math.PI*2);ctx.fill();ctx.restore()}
 const action=findAction(name),mask=action&&actionMask(action),im=realmTintMask(mask,ink);
 if(im){const scale=(diameter*0.95)/Math.max(im.width,im.height),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,cx-w/2,cy-h/2,w,h)}
 else{ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=Math.max(1,diameter*.012);ctx.beginPath();ctx.arc(cx,cy,diameter*.45,0,Math.PI*2);ctx.stroke();realmText(ctx,'?',cx,cy,diameter*.7,diameter*.45,ink,bodyFont,true);ctx.restore()}
}
function realmRowGeometry(count,left,right,{locked=false,panelWidth=933}={}){
 if(!count)return {diameter:0,centers:[]};
 const available=Math.max(1,right-left),minGap=count>3?18:24,full=225;
 const diameter=Math.max(.5,Math.min(full,(available-(count-1)*minGap)/count>0?(available-(count-1)*minGap)/count:available/(count*1.16)));
 if(count===1)return {diameter,centers:[(left+right)/2]};
 // The supplied template's normal row pitches are 352px and 289px. Larger
 // locations spread out; small locations pack and shrink only when they must.
 const desired=(count===2?352:count===3?289:diameter+minGap)*Math.max(1,panelWidth/933);
 const step=Math.min(desired,(available-diameter)/(count-1)),span=step*(count-1),center=(left+right)/2;
 return {diameter,centers:Array.from({length:count},(_,i)=>center-span/2+i*step)}
}
function realmDrawActions(ctx,items,x,panelW,y,ink,locked=false){
 if(!items.length)return;
 const left=x+50,right=x+panelW-18-(locked?(items.length===2?110:items.length>=3?70:0):0);
 const geom=realmRowGeometry(items.length,left,right,{locked,panelWidth:panelW});
 const background=printRenderOptions?.transparent?null:{color:effectiveRealmColors().bg,opacity:100};
 geom.centers.forEach((cx,i)=>realmActionSymbol(ctx,items[i],cx,y,geom.diameter,ink,background))
}
// Both Realm frames use the same line spacing and therefore the same physical
// ornament size, inset, rotation and border cutback settings.
function realmDrawFrameOrnaments(ctx,ink,image,imageX,imageY,frameW,frameH,corners){
 const o=effectiveRealmOrnament(),mask=o.ornamentMode==='custom'?maskFor(o.asset):presetOrnament(o.ornamentMode);
 if(!mask){ctx.drawImage(image,imageX,imageY);return}
 const frame=smallCanvas(frameW,frameH),t=frame.getContext('2d');t.drawImage(image,imageX,imageY);
 const factor=.70*Number(o.ornamentSize)/Math.max(mask.width,mask.height),w=mask.width*factor,h=mask.height*factor,inset=Number(o.ornamentInset)*.70,rot=o.ornamentOrientation==='rotate';
 const ht=o.autoOrnamentTrim?Math.max(0,w+inset-1):Number(o.ornamentCutH)*.70,vt=o.autoOrnamentTrim?Math.max(0,h+inset-1):Number(o.ornamentCutV)*.70;
 const settings={hTrim:ht,vTrim:vt,innerH:o.separateInnerTrim&&!o.autoOrnamentTrim?Number(o.ornamentInnerCutH)*.70:ht,innerV:o.separateInnerTrim&&!o.autoOrnamentTrim?Number(o.ornamentInnerCutV)*.70:vt};
 const transforms=corners.map((c,i)=>({...c,transpose:rot&&(i===1||i===3)}));
 for(const c of transforms)eraseCornerBorder(t,c,settings);ctx.drawImage(frame,0,0);
 const tinted=realmTintMask(mask,ink);if(!tinted)return;
 for(const c of transforms){ctx.save();cornerTransform(ctx,c);if(c.transpose)ctx.transform(0,1,1,0,0,0);ctx.drawImage(tinted,inset,inset,w,h);ctx.restore()}
}
function realmDrawObjectiveFrame(ctx,ink){
 const image=layers.realmObjectiveFrame&&tintedLayer('realmObjectiveFrame',ink);
 if(!image){ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(92,819,527,377);ctx.strokeRect(101,828,509,359);return}
 realmDrawFrameOrnaments(ctx,ink,image,88,810,722,1275,[
  {x:92,y:819,sx:1,sy:1},{x:619,y:819,sx:-1,sy:1},{x:619,y:1196,sx:-1,sy:-1},{x:92,y:1196,sx:1,sy:-1}
 ]);
}
function realmDrawBackFrame(ctx,ink){
 const image=layers.realmBackFrame&&tintedLayer('realmBackFrame',ink);
 if(!image){ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(37.5,37.5,1823,1200);ctx.strokeRect(46.5,46.5,1805,1182);return}
 realmDrawFrameOrnaments(ctx,ink,image,36,36,1900,1275,[
  {x:37.5,y:37.5,sx:1,sy:1},{x:1860.5,y:37.5,sx:-1,sy:1},
  {x:1860.5,y:1237.5,sx:-1,sy:-1},{x:37.5,y:1237.5,sx:1,sy:-1}
 ]);
}
function renderRealm(target=realmCanvas){
 const ctx=target.getContext('2d'),r=realmData(),colors=effectiveRealmColors(),panelW=realmPanelWidth();
 if(target.width!==REALM_W)target.width=REALM_W;if(target.height!==REALM_H)target.height=REALM_H;
 ctx.clearRect(0,0,REALM_W,REALM_H);if(!printRenderOptions?.transparent){ctx.fillStyle=colors.bg;ctx.fillRect(0,0,REALM_W,REALM_H);realmTexture(ctx,[0,0,REALM_W,REALM_H]);}
 // Portrait retains its dimensions at all location counts.
 realmArtwork(ctx,r.portrait,0,0,REALM_PORTRAIT_W,REALM_H,0,'Villain portrait');
 if(!printRenderOptions?.transparent||printRenderOptions?.artwork!==false){const shade=ctx.createLinearGradient(0,0,0,185);shade.addColorStop(0,'#000b');shade.addColorStop(1,'#0000');ctx.fillStyle=shade;ctx.fillRect(0,0,REALM_PORTRAIT_W,185)}
 realmText(ctx,(project.name.trim()||'Villain Name').toUpperCase(),361,69,660,52,colors.ink);
 // The objective and optional label bands use the same recolored texture.
 const fill=(x,y,w,h)=>{if(printRenderOptions?.transparent){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;ctx.fillRect(x,y,w,h);ctx.restore();return}ctx.fillStyle=colors.bg;ctx.fillRect(x,y,w,h);realmTexture(ctx,[x,y,w,h])};
 fill(65,791,574,429);
 if(r.upperLabel.trim()){fill(65,748,574,43);realmText(ctx,r.upperLabel.toUpperCase(),352,781,560,43,colors.ink)}
 if(r.lowerLabel.trim()){fill(65,1220,574,55);realmText(ctx,r.lowerLabel.toUpperCase(),352,1237,560,43,colors.ink)}
 realmDrawObjectiveFrame(ctx,colors.gold);
 if(layers.realmObjectiveDivider)ctx.drawImage(tintedLayer('realmObjectiveDivider',colors.gold),110,944);else{ctx.strokeStyle=colors.gold;ctx.beginPath();ctx.moveTo(110,956);ctx.lineTo(597,956);ctx.stroke()}
 const villain=(project.name.trim()||'Villain Name').toUpperCase();realmText(ctx,villain+"'S",354,866,480,50,colors.ink);realmText(ctx,'OBJECTIVE',354,916,480,50,colors.ink);
 realmWrappedObjective(ctx,r.objective,354,976,500,207,colors.ink);
 // Each location receives an equal share of the fixed 3732px area.
 for(let i=0;i<r.locations.length;i++){
  const l=r.locations[i],x=REALM_PORTRAIT_W+i*panelW,artX=x+34,artW=panelW-36;
  realmArtwork(ctx,l,artX,REALM_ART_TOP,artW,REALM_ART_H,33,'Location artwork');
  ctx.save();realmRounded(ctx,artX,REALM_ART_TOP,artW,REALM_ART_H,33);ctx.clip();
  const showUpperShade=!printRenderOptions?.transparent||printRenderOptions?.artwork!==false;
  if(showUpperShade&&layers.realmUpperMask&&r.upperBackground.opacity>0){ctx.globalAlpha=r.upperBackground.opacity/100;realmSlice(ctx,tintedLayer('realmUpperMask',r.upperBackground.color),x,0,panelW,REALM_H);ctx.globalAlpha=1}
  else if(showUpperShade&&!layers.realmUpperMask){ctx.fillStyle=r.upperBackground.color;ctx.globalAlpha=r.upperBackground.opacity/100;ctx.fillRect(artX,REALM_ART_TOP,artW,315);ctx.globalAlpha=1}
  realmDrawActions(ctx,l.upper,x,panelW,265,colors.gold,false);
  realmDrawActions(ctx,l.lower,x,panelW,861,colors.gold,l.locked);ctx.restore();
  if(layers.realmLocationFrame)realmSlice(ctx,tintedLayer('realmLocationFrame',colors.gold),x,0,panelW,REALM_H);
  else{ctx.strokeStyle=colors.gold;ctx.lineWidth=3;realmRounded(ctx,artX,REALM_ART_TOP,artW,REALM_ART_H,33);ctx.stroke()}
  if(l.locked){const small=l.lower.length>=3,key=small?'realmLockSmall':'realmLockLarge',im=layers[key]&&tintedLayer(key,colors.gold);
   if(im){const scale=Math.min(1,panelW/600),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,x+panelW-13-w,(small?991:976)-h,w,h)}}
  const titleY=l.subtitle.trim()?1054:1066;
  realmText(ctx,(l.name||'Location '+(i+1)).toUpperCase(),x+panelW/2+16,titleY,Math.max(30,panelW-73),52,colors.ink);
  if(l.subtitle.trim())realmText(ctx,l.subtitle,x+panelW/2+16,1101,Math.max(30,panelW-72),32,colors.ink,bodyFont)
 }
 if(layers.realmSeam)ctx.drawImage(tintedLayer('realmSeam',colors.gold),710,0);
 return target
}
