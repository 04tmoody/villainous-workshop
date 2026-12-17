function backWorld(l,x,y){const a=l.angle*Math.PI/180;return {x:l.x+x*Math.cos(a)-y*Math.sin(a),y:l.y+x*Math.sin(a)+y*Math.cos(a)}}
function backHandles(l){const d=backLayerDimensions(l);if(!d)return null;const corners=[[-d.w/2,-d.h/2],[d.w/2,-d.h/2],[d.w/2,d.h/2],[-d.w/2,d.h/2]].map(([x,y])=>backWorld(l,x,y));return {corners,rotate:backWorld(l,0,-d.h/2-29),top:backWorld(l,0,-d.h/2),d}}
function backDrawOverlay(){
 const ctx=backCanvas.getContext('2d'),l=selectedBackLayer();ctx.save();
 if($('backGuides').checked){ctx.strokeStyle='#6caee8';ctx.lineWidth=1;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(BACK_CX,BACK_ART.y);ctx.lineTo(BACK_CX,BACK_ART.y+BACK_ART.h);ctx.stroke();ctx.setLineDash([])}
 if(l&&!l.hidden){const b=backHandles(l);if(b){ctx.strokeStyle='#75b7fc';ctx.lineWidth=1.5;ctx.beginPath();for(const [i,p] of b.corners.entries())i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);ctx.closePath();ctx.stroke();if(!l.locked){ctx.beginPath();ctx.moveTo(b.top.x,b.top.y);ctx.lineTo(b.rotate.x,b.rotate.y);ctx.stroke();ctx.fillStyle='#fff';for(const p of b.corners){ctx.fillRect(p.x-5,p.y-5,10,10);ctx.strokeRect(p.x-5,p.y-5,10,10)}ctx.beginPath();ctx.arc(b.rotate.x,b.rotate.y,6,0,Math.PI*2);ctx.fill();ctx.stroke()}}}
 ctx.restore()
}
function requestBackRender(){if(page!=='back'||backRenderPending)return;backRenderPending=true;requestAnimationFrame(()=>{backRenderPending=false;if(page==='back'){renderCardBack(backDeck);backDrawOverlay();updateBackFields()}})}
function saveBackHistory(before,group=null){
 const now=Date.now();if(!group||!backHistoryGroup||backHistoryGroup.key!==group||now-backHistoryGroup.time>600){backUndoStack.push(before);if(backUndoStack.length>80)backUndoStack.shift()}
 backHistoryGroup=group?{key:group,time:now}:null;backRedoStack=[];dirty();updateBackHistory()
}
function backEdit(fn,{group=null,refresh=true}={}){if(loading)return;const before=copy(project.backs);fn();if(JSON.stringify(before)===JSON.stringify(project.backs))return;saveBackHistory(before,group);if(refresh)refreshBackEditor();else{updateBackFields();requestBackRender()}}
function updateBackHistory(){$('backUndo').disabled=!backUndoStack.length;$('backRedo').disabled=!backRedoStack.length}
function undoBack(redo=false){const from=redo?backRedoStack:backUndoStack,to=redo?backUndoStack:backRedoStack;if(!from.length||loading)return;to.push(copy(project.backs));project.backs=from.pop();backHistoryGroup=null;dirty();refreshBackEditor()}
function backThumb(l){const mask=maskFor(l.asset);if(!mask)return '';if(!backThumbnailCache.has(mask)){const n=58/Math.max(mask.width,mask.height),c=smallCanvas(Math.max(1,Math.round(mask.width*n)),Math.max(1,Math.round(mask.height*n))),t=c.getContext('2d');t.drawImage(mask,0,0,c.width,c.height);t.globalCompositeOperation='source-in';t.fillStyle='#e8c780';t.fillRect(0,0,c.width,c.height);backThumbnailCache.set(mask,c.toDataURL('image/png'))}return backThumbnailCache.get(mask)}
function selectBackLayer(id){backSelected=id;refreshBackEditor()}
function backReorder(id,delta){const ls=backLayers(),i=ls.findIndex(l=>l.id===id),to=i+delta;if(i<0||to<0||to>=ls.length)return;backEdit(()=>ls.splice(to,0,ls.splice(i,1)[0]))}
function refreshBackList(){
 const root=$('backLayerList'),ls=backLayers();root.replaceChildren();if(!ls.length){root.append(element('small',null,'No artwork yet. Add individual images or one complete transparent design.'));return}
 for(let i=ls.length-1;i>=0;i--){
  const l=ls[i],row=element('div','back-layer-row'+(l.id===backSelected?' selected':''));row.draggable=true;
  const pic=element('img');pic.alt='';pic.src=backThumb(l);const pick=newButton(l.name||'Artwork','back-layer-pick',()=>selectBackLayer(l.id));pick.title=l.name;
  const visibility=newButton(l.hidden?'Show':'Hide','secondary back-layer-toggle'+(l.hidden?' off':''),()=>backEdit(()=>l.hidden=!l.hidden));
  const lock=newButton(l.locked?'Unlock':'Lock','secondary back-layer-toggle'+(!l.locked?' off':''),()=>backEdit(()=>l.locked=!l.locked));
  const up=newButton('↑','secondary',()=>backReorder(l.id,1)),down=newButton('↓','secondary',()=>backReorder(l.id,-1));up.disabled=i===ls.length-1;down.disabled=i===0;up.title='Move layer forward';down.title='Move layer backward';
  row.addEventListener('dragstart',e=>{backListDrag=l.id;e.dataTransfer.setData('text/plain',l.id);e.dataTransfer.effectAllowed='move'});
  row.addEventListener('dragover',e=>{if(backListDrag&&backListDrag!==l.id){e.preventDefault();row.classList.add('drag-over')}});
  row.addEventListener('dragleave',()=>row.classList.remove('drag-over'));
  row.addEventListener('dragend',()=>{backListDrag=null;row.classList.remove('drag-over')});
  row.addEventListener('drop',e=>{e.preventDefault();row.classList.remove('drag-over');const from=ls.findIndex(v=>v.id===backListDrag);if(from>=0&&from!==i)backEdit(()=>ls.splice(i,0,ls.splice(from,1)[0]));backListDrag=null});
  row.append(pic,pick,visibility,lock,up,down);root.append(row)
 }
}
function updateBackFields(){
 const l=selectedBackLayer();$('backSelectedControls').hidden=!l;if(!l)return;$('backDelete').disabled=l.locked;
 for(const [id,key] of [['backLayerName','name'],['backX','x'],['backY','y'],['backSize','size'],['backAngle','angle'],['backSymmetry','symmetry'],['backStrokeMode','strokeMode'],['backStrokeAdjust','strokeAdjust']]){
  if(document.activeElement!==$(id))setValue(id,typeof l[key]==='number'?Math.round(l[key]*100)/100:l[key]);$(id).disabled=l.locked&&key!=='name'
 }
 for(const [id,key] of [['backFlipX','flipX'],['backFlipY','flipY']]){$(id).checked=l[key];$(id).disabled=l.locked}
 for(const id of ['backFit','backCenterX','backCenterY'])$(id).disabled=l.locked;
 $('backSizeValue').textContent=Math.round(l.size)+' px';$('backAngleValue').textContent=Math.round(l.angle)+'°';$('backStrokeValue').textContent=(l.strokeAdjust>0?'+':'')+l.strokeAdjust+' px';
 const d=backLayerDimensions(l),cached=d&&backStrokeCache.get(backStrokeKey(l,d));$('backStrokeInfo').textContent=l.strokeMode==='original'?'Original line weight; manual adjustment is nondestructive.':cached&&!cached.isLineArt?'Filled or broad artwork: automatic matching left it unchanged.':'Automatic matching estimates line thickness; fine details may need manual adjustment.';
}
function refreshBackAppearance(){
 const b=project.backs[backDeck],co=backColors(backDeck),o=backOrnament(backDeck);
 $('backOverrideColors').checked=!!b.colors;$('backColorFields').hidden=!b.colors;for(const [id,key] of [['backBg','bg'],['backGold','gold'],['backInk','ink']])setValue(id,co[key]);
 $('backOverrideOrnament').checked=!!b.ornament;$('backOrnamentFields').hidden=!b.ornament;
 for(const [id,key] of [['backOrnamentMode','ornamentMode'],['backOrnamentOrientation','ornamentOrientation'],['backOrnamentSize','ornamentSize'],['backOrnamentInset','ornamentInset'],['backCutH','ornamentCutH'],['backCutV','ornamentCutV']])setValue(id,o[key]);
 $('backOrnamentSizeValue').textContent=o.ornamentSize+' px';$('backOrnamentInsetValue').textContent=o.ornamentInset+' px';$('backAutoTrim').checked=o.autoOrnamentTrim;$('backManualTrim').hidden=o.autoOrnamentTrim;$('backOrnamentAdjust').hidden=o.ornamentMode==='none';$('backOrnamentStatus').textContent=o.asset?'Custom ornament loaded.':''
}
function refreshBackEditor(){
 if(page!=='back')return;if(!selectedBackLayer())backSelected=backLayers().at(-1)?.id||null;
 for(const [deck,id] of [['villain','backVillain'],['fate','backFate']]){const active=backDeck===deck;$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}
 $('backIndependentLabel').hidden=backDeck==='villain';$('backIndependent').checked=!!project.backs[backDeck].independent;
 $('backIndependentText').textContent='Independent '+(backDeck==='fate'?'Fate':deckName(backDeck))+' artwork';
 const extras=deckIds().filter(id=>!isBuiltinDeck(id));$('backExtraDecks').hidden=!extras.length;fillDeckSelect($('backExtraDecks'),extras,'Additional decks',backDeck);
 $('backSubtitle').textContent=(backComposition(backDeck)==='villain'?'Shared Villain artwork':'Independent '+deckName(backDeck)+' artwork')+' · 750 × 1050 px';
 refreshBackList();updateBackFields();refreshBackAppearance();updateBackHistory();requestBackRender()
}
function openCardBack(deck){
 if(loading)return;commit();editorKind=null;page='back';currentDeck=backDeck=deck;backSelected=null;backUploadEpoch++;renderGeneration++;
 for(const id of ['editorView','editorTop','realmView','overviewView','deckView'])$(id).hidden=true;$('backView').hidden=false;activateNav(deck);updateHeader();refreshBackEditor();window.scrollTo(0,0)
}
function backSwitchDeck(deck){if(deck===backDeck||loading)return;const previous=backComposition();currentDeck=backDeck=deck;backUploadEpoch++;if(previous!==backComposition())backSelected=null;activateNav(deck);refreshBackEditor()}
function cropBackMask(img){
 const ratio=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*ratio)),h=Math.max(1,Math.round(img.naturalHeight*ratio));
 const tmp=smallCanvas(w,h),t=tmp.getContext('2d',{willReadFrequently:true});t.drawImage(img,0,0,w,h);const pixels=t.getImageData(0,0,w,h).data;
 let x1=w,y1=h,x2=-1,y2=-1,transparent=false;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=pixels[(y*w+x)*4+3];if(a===0)transparent=true;if(a){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)}}
 if(x2<0)throw new Error('The image is completely transparent.');if(!transparent)throw new Error('Upload an image with a transparent background (PNG, WebP or SVG).');
 const c=smallCanvas(x2-x1+1,y2-y1+1);c.getContext('2d').drawImage(tmp,x1,y1,c.width,c.height,0,0,c.width,c.height);return c
}
async function uploadBackImages(files,full=false){
 if(!files?.length)return;const pid=project.id,epoch=backUploadEpoch,deck=backComposition(),created=[];let failures=[];
 $('backUploadStatus').textContent='Loading artwork…';
 for(const file of files){try{
  const url=await readImageFile(file);if(!['image/png','image/webp','image/svg+xml'].includes(mimeOf(url)))throw new Error('Choose a transparent PNG, WebP or SVG.');
  const im=await imageFromURL(url),mask=cropBackMask(im);if(pid!==project.id||epoch!==backUploadEpoch||page!=='back')return;
  const asset=putAsset(mask.toDataURL('image/png'),mask),size=Math.min(1800,full?backFitSize(mask):Math.min(220,backFitSize(mask)));
  created.push({id:uid(),asset,name:file.name.replace(/\.[^.]+$/,'').slice(0,100)||'Artwork',x:BACK_CX,y:BACK_CY,size,angle:0,flipX:false,flipY:false,symmetry:'none',strokeMode:'match',strokeAdjust:0,hidden:false,locked:false})
 }catch(e){failures.push(file.name+': '+e.message)}}
 if(pid!==project.id||epoch!==backUploadEpoch||page!=='back')return;
 if(created.length)backEdit(()=>{project.backs[deck].layers.push(...created);backSelected=created.at(-1).id});
 $('backUploadStatus').textContent=(created.length?created.length+' image'+(created.length===1?'':'s')+' added. ':'')+failures.join(' ');$('backUpload').value=''
}
function backPoint(e){const r=backCanvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
function backHitLayer(point){
 const ls=backLayers();for(let i=ls.length-1;i>=0;i--){const l=ls[i];if(l.hidden)continue;const d=backLayerDimensions(l);if(!d)continue;for(const pair of backLayerCopies(l)){
  const r=backReflect(l,pair),px=(point.x-r.x)*r.sx,py=(point.y-r.y)*r.sy,a=-l.angle*Math.PI/180,x=px*Math.cos(a)-py*Math.sin(a),y=px*Math.sin(a)+py*Math.cos(a);
  if(Math.abs(x)<=d.w/2&&Math.abs(y)<=d.h/2)return {l,pair}
 }}return null
}
function backClamp(v,min,max){return Math.min(max,Math.max(min,v))}
function backNormAngle(v){return ((v+180)%360+360)%360-180}
function backPointerDown(e){
 if(loading||e.button!==0)return;const point=backPoint(e),l=selectedBackLayer(),b=l&&!l.hidden&&!l.locked?backHandles(l):null,dist=p=>Math.hypot(p.x-point.x,p.y-point.y);
 let mode=null,hit=null;if(b&&dist(b.rotate)<16){mode='rotate';hit={l,pair:[1,1]}}else if(b&&b.corners.some(p=>dist(p)<16)){mode='scale';hit={l,pair:[1,1]}}else{hit=backHitLayer(point);mode=hit?'move':null}
 if(!hit){backSelected=null;refreshBackList();updateBackFields();requestBackRender();return}
 backSelected=hit.l.id;document.activeElement?.blur?.();refreshBackEditor();if(hit.l.locked)return;e.preventDefault();backCanvas.setPointerCapture?.(e.pointerId);
 backDrag={id:hit.l.id,mode,pair:hit.pair,initial:copy(hit.l),point,before:copy(project.backs),radius:Math.max(1,Math.hypot(point.x-hit.l.x,point.y-hit.l.y)),angle:Math.atan2(point.y-hit.l.y,point.x-hit.l.x),pointerId:e.pointerId};backCanvas.style.cursor=mode==='move'?'grabbing':mode==='scale'?'nwse-resize':'crosshair'
}
function backPointerMove(e){
 if(!backDrag||e.pointerId!==backDrag.pointerId)return;const l=backLayers().find(v=>v.id===backDrag.id);if(!l)return;const p=backPoint(e),d=backDrag,o=d.initial;
 if(d.mode==='move'){
  let x=o.x+(p.x-d.point.x)*d.pair[0],y=o.y+(p.y-d.point.y)*d.pair[1];
  if($('backSnap').checked){if(Math.abs(x-BACK_CX)<8)x=BACK_CX;if(Math.abs(y-BACK_CY)<8)y=BACK_CY}
  l.x=backClamp(Math.round(x),-750,1500);l.y=backClamp(Math.round(y),-1050,2100)
 }else if(d.mode==='scale'){l.size=backClamp(Math.round(o.size*Math.hypot(p.x-o.x,p.y-o.y)/d.radius),5,1800)}
 else{let a=backNormAngle(o.angle+(Math.atan2(p.y-o.y,p.x-o.x)-d.angle)*180/Math.PI);if($('backSnap').checked&&Math.abs(a-Math.round(a/15)*15)<3)a=Math.round(a/15)*15;l.angle=Math.round(a)}
 updateBackFields();requestBackRender()
}
function backPointerEnd(e){if(!backDrag||e.pointerId!==backDrag.pointerId)return;const old=backDrag.before;backDrag=null;backCanvas.style.cursor='crosshair';if(JSON.stringify(old)!==JSON.stringify(project.backs))saveBackHistory(old);refreshBackEditor()}
async function exportCardBack(){if(loading||!ready)return;const deck=backDeck;busy('Exporting card back','Rendering 750 × 1050 px…');try{const c=smallCanvas(W,H);renderCardBack(deck,c);const bytes=await canvasPNG(c);downloadBlob(new Blob([bytes],{type:'image/png'}),safeName(project.name,'villain')+'-'+(isBuiltinDeck(deck)?deck:safeName(deckName(deck),'deck'))+'-back.png');toast('Card back exported.')}catch(e){reportError(e)}finally{endBusy()}}
$('backVillain').addEventListener('click',()=>backSwitchDeck('villain'));$('backFate').addEventListener('click',()=>backSwitchDeck('fate'));
$('backReturn').addEventListener('click',()=>navigate(backDeck));$('editCardBack').addEventListener('click',()=>openCardBack(currentDeck));$('backExport').addEventListener('click',exportCardBack);
$('backIndependent').addEventListener('change',()=>backEdit(()=>{const f=project.backs[backDeck];if(backDeck==='villain')return;if($('backIndependent').checked&&!f.initialized){f.layers=copy(project.backs.villain.layers).map(l=>({...l,id:uid()}));f.initialized=true}f.independent=$('backIndependent').checked;backSelected=null}));
$('backAdd').addEventListener('click',()=>{backUploadFull=false;$('backUpload').click()});$('backAddFull').addEventListener('click',()=>{backUploadFull=true;$('backUpload').click()});
$('backUpload').addEventListener('change',()=>uploadBackImages(Array.from($('backUpload').files||[]),backUploadFull));
$('backUndo').addEventListener('click',()=>undoBack());$('backRedo').addEventListener('click',()=>undoBack(true));
for(const id of ['backGuides','backSnap'])$(id).addEventListener('change',requestBackRender);
$('backLayerName').addEventListener('change',()=>{const l=selectedBackLayer();if(l)backEdit(()=>l.name=val('backLayerName').slice(0,100))});
for(const [id,key,min,max] of [['backX','x',-750,1500],['backY','y',-1050,2100],['backSize','size',5,1800],['backAngle','angle',-180,180],['backStrokeAdjust','strokeAdjust',-4,4]]){
 $(id).addEventListener(id==='backX'||id==='backY'?'change':'input',()=>{const l=selectedBackLayer();if(l&&!l.locked&&Number.isFinite(+val(id)))backEdit(()=>l[key]=backClamp(+val(id),min,max),{group:id+':'+l.id,refresh:false})})
}
for(const [id,key] of [['backSymmetry','symmetry'],['backStrokeMode','strokeMode']])$(id).addEventListener('change',()=>{const l=selectedBackLayer();if(l&&!l.locked)backEdit(()=>l[key]=val(id))});
for(const [id,key] of [['backFlipX','flipX'],['backFlipY','flipY']])$(id).addEventListener('change',()=>{const l=selectedBackLayer();if(l&&!l.locked)backEdit(()=>l[key]=$(id).checked)});
$('backFit').addEventListener('click',()=>{const l=selectedBackLayer(),m=l&&maskFor(l.asset);if(m&&!l.locked)backEdit(()=>{l.size=backFitSize(m);l.x=BACK_CX;l.y=BACK_CY;l.angle=0})});
$('backCenterX').addEventListener('click',()=>{const l=selectedBackLayer();if(l&&!l.locked)backEdit(()=>l.x=BACK_CX)});$('backCenterY').addEventListener('click',()=>{const l=selectedBackLayer();if(l&&!l.locked)backEdit(()=>l.y=BACK_CY)});
$('backDuplicate').addEventListener('click',()=>{const l=selectedBackLayer();if(l)backEdit(()=>{const next={...copy(l),id:uid(),name:(l.name+' copy').slice(0,100),x:backClamp(l.x+14,-750,1500),y:backClamp(l.y+14,-1050,2100),locked:false};const ls=backLayers();ls.splice(ls.indexOf(l)+1,0,next);backSelected=next.id})});
$('backDelete').addEventListener('click',()=>{const l=selectedBackLayer();if(l&&!l.locked)backEdit(()=>{const ls=backLayers();ls.splice(ls.indexOf(l),1);backSelected=null})});
$('backOverrideColors').addEventListener('change',()=>backEdit(()=>project.backs[backDeck].colors=$('backOverrideColors').checked?backColors(backDeck):null));
for(const [id,key] of [['backBg','bg'],['backGold','gold'],['backInk','ink']])$(id).addEventListener('input',()=>{const co=project.backs[backDeck].colors;if(co)backEdit(()=>co[key]=val(id),{group:id,refresh:false})});
$('backOverrideOrnament').addEventListener('change',()=>backEdit(()=>project.backs[backDeck].ornament=$('backOverrideOrnament').checked?copy(backOrnament(backDeck)):null));
for(const [id,key] of [['backOrnamentMode','ornamentMode'],['backOrnamentOrientation','ornamentOrientation'],['backOrnamentSize','ornamentSize'],['backOrnamentInset','ornamentInset'],['backCutH','ornamentCutH'],['backCutV','ornamentCutV']])$(id).addEventListener('input',()=>{const o=project.backs[backDeck].ornament;if(o)backEdit(()=>{o[key]=val(id);if(key==='ornamentCutH'||key==='ornamentCutV')o.separateInnerTrim=false},{group:id,refresh:true})});
$('backAutoTrim').addEventListener('change',()=>{const o=project.backs[backDeck].ornament;if(o)backEdit(()=>o.autoOrnamentTrim=$('backAutoTrim').checked)});
$('backOrnamentUpload').addEventListener('change',async()=>{const file=$('backOrnamentUpload').files?.[0],deck=backDeck,o=project.backs[deck].ornament,pid=project.id;if(!file||!o)return;try{const im=await imageFromURL(await readImageFile(file)),mask=cropOrnamentMask(im,true);if(project.id!==pid||project.backs[deck].ornament!==o)return;backEdit(()=>{o.asset=putAsset(mask.toDataURL('image/png'),mask);o.ornamentMode='custom';o.autoOrnamentTrim=true})}catch(e){reportError(e)}finally{$('backOrnamentUpload').value=''}});
backCanvas.addEventListener('pointerdown',backPointerDown);backCanvas.addEventListener('pointermove',backPointerMove);backCanvas.addEventListener('pointerup',backPointerEnd);backCanvas.addEventListener('pointercancel',backPointerEnd);backCanvas.addEventListener('lostpointercapture',backPointerEnd);
window.addEventListener('keydown',e=>{if(page!=='back'||loading||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;const l=selectedBackLayer();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoBack(e.shiftKey)}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();undoBack(true)}else if(l&&!l.locked&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=e.shiftKey?10:1;backEdit(()=>{l.x=backClamp(l.x+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0),-750,1500);l.y=backClamp(l.y+(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0),-1050,2100)},{group:'nudge:'+l.id,refresh:false})}});

