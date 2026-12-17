function realmDrawSelection(){
 if(page!=='realm'||$('realmView').hidden||realmSide==='back')return;
 const box=$('realmPreviewBox').getBoundingClientRect(),cv=realmCanvas.getBoundingClientRect(),selection=$('realmSelection');
 if(!cv.width||!cv.height)return;
 const i=realmData().locations.findIndex(l=>l.id===realmSelected),pw=realmPanelWidth(),left=i<0?0:REALM_PORTRAIT_W+i*pw,width=i<0?REALM_PORTRAIT_W:pw;
 selection.style.left=cv.left-box.left+left/REALM_W*cv.width+'px';selection.style.top=cv.top-box.top+'px';selection.style.width=width/REALM_W*cv.width+'px';selection.style.height=cv.height+'px'
}
function requestRealmRender(){
 if(realmRenderPending||page!=='realm')return;
 realmRenderPending=true;requestAnimationFrame(()=>{realmRenderPending=false;if(page==='realm'){renderCurrentRealm();realmDrawSelection()}})
}
function realmChange(){dirty();updateHeader();requestRealmRender()}
function refreshRealmTabs(){
 const tabs=$('realmTabs');tabs.replaceChildren();
 const p=newButton('Villain panel',realmSelected==='portrait'?'active':'',()=>selectRealmPanel('portrait'));tabs.append(p);
 realmData().locations.forEach((l,i)=>{
  const name=l.name.trim()||'Location '+(i+1),b=newButton((i+1)+'. '+name,realmSelected===l.id?'active':'',()=>selectRealmPanel(l.id));b.title=name;b.draggable=true;
  b.addEventListener('dragstart',e=>{realmDragId=l.id;e.dataTransfer.setData('text/plain',l.id);e.dataTransfer.effectAllowed='move'});
  b.addEventListener('dragover',e=>{if(realmDragId&&realmDragId!==l.id){e.preventDefault();b.classList.add('drag-over')}});
  b.addEventListener('dragleave',()=>b.classList.remove('drag-over'));
  b.addEventListener('dragend',()=>{realmDragId=null;b.classList.remove('drag-over')});
  b.addEventListener('drop',e=>{e.preventDefault();b.classList.remove('drag-over');const idx=realmData().locations.findIndex(v=>v.id===realmDragId);if(idx>=0&&idx!==i)reorderRealm(idx,i)});
  tabs.append(b)
 })
}
function realmAvailableActions(){return [...actionDefs.map(a=>a.name),...Array.from(customActions.values()).filter(a=>!actionDefs.some(d=>actionKey(d.name)===actionKey(a.name))).map(a=>a.name)]}
function refreshRealmActionRows(){
 const l=selectedRealmLocation();
 for(const [key,id] of [['upper','realmUpperActions'],['lower','realmLowerActions']]){
  const root=$(id);root.replaceChildren();if(!l)continue;const actions=realmAvailableActions();
  if(!l[key].length)root.append(element('small',null,'No actions'));
  l[key].forEach((name,i)=>{
   const row=element('div','realm-action-entry'),preview=smallCanvas(56,56);realmActionSymbol(preview.getContext('2d'),name,28,28,49,effectiveRealmColors().gold,{color:effectiveRealmColors().bg,opacity:100});
   const select=element('select');select.setAttribute('aria-label',(key==='upper'?'Upper':'Lower')+' action '+(i+1));
   const choices=actions.includes(name)?actions:[name,...actions];for(const a of choices){const o=element('option',null,a+(findAction(a)?'':' (missing icon)'));o.value=a;select.append(o)}select.value=name;
   select.addEventListener('change',()=>{l[key][i]=select.value;refreshRealmActionRows();realmChange()});
   const remove=newButton('×','secondary',()=>{l[key].splice(i,1);refreshRealmActionRows();realmChange()});remove.setAttribute('aria-label','Remove action '+(i+1));row.append(preview,select,remove);root.append(row)
  })
 }
}
function selectRealmPanel(id){
 realmSelected=id==='portrait'||realmData().locations.some(l=>l.id===id)?id:'portrait';
 const l=selectedRealmLocation(),r=realmData();$('realmPortraitFields').hidden=!!l;$('realmLocationFields').hidden=!l;$('realmReorder').hidden=!l;
 const index=r.locations.indexOf(l);$('realmEditorTitle').textContent=l?'Location '+(index+1):'Villain panel';
 if(l){setValue('realmLocationName',l.name);setValue('realmSubtitle',l.subtitle);$('realmLocked').checked=l.locked;$('realmMoveLeft').disabled=index<=0;$('realmMoveRight').disabled=index>=r.locations.length-1}
 else{setValue('realmName',project.name);setValue('realmObjective',r.objective);setValue('realmUpperLabel',r.upperLabel);setValue('realmLowerLabel',r.lowerLabel)}
 const a=selectedRealmArt();setValue('realmZoom',a.zoom);setValue('realmX',a.x);setValue('realmY',a.y);$('realmArtwork').value='';$('realmArtworkStatus').textContent=a.art?'Artwork loaded.':'';
 refreshRealmTabs();refreshRealmActionRows();realmDrawSelection();requestRealmRender()
}
function refreshRealmAppearance(){
 const r=realmData(),co=effectiveRealmColors(),o=effectiveRealmOrnament();
 $('realmOverrideColors').checked=!!r.colors;$('realmColorFields').hidden=!r.colors;
 setValue('realmBg',co.bg);setValue('realmGold',co.gold);setValue('realmInk',co.ink);
 setValue('realmUpperColor',r.upperBackground.color);setValue('realmUpperOpacity',r.upperBackground.opacity);$('realmUpperOpacityValue').textContent=r.upperBackground.opacity+'%';
 $('realmOverrideOrnament').checked=!!r.ornament;$('realmOrnamentFields').hidden=!r.ornament;
 setValue('realmOrnamentMode',o.ornamentMode);setValue('realmOrnamentOrientation',o.ornamentOrientation);setValue('realmOrnamentSize',o.ornamentSize);setValue('realmOrnamentInset',o.ornamentInset);$('realmOrnamentSizeValue').textContent=o.ornamentSize+' px';$('realmOrnamentInsetValue').textContent=o.ornamentInset+' px';
 $('realmAutoOrnamentTrim').checked=o.autoOrnamentTrim;setValue('realmOrnamentCutH',o.ornamentCutH);setValue('realmOrnamentCutV',o.ornamentCutV);$('realmManualTrim').hidden=o.autoOrnamentTrim;$('realmOrnamentAdjustments').hidden=o.ornamentMode==='none';$('realmOrnamentStatus').textContent=o.asset?'Custom ornament loaded.':''
}
function showRealm(){
 if(!project.realm)project.realm=defaultRealm();$('realmView').hidden=false;
 const back=realmSide==='back';
 for(const id of ['realmCountControls','realmTabs','realmFrontEditor','realmSelection'])$(id).hidden=back;
 $('realmBackEditor').hidden=!back;
 for(const [id,active] of [['realmFrontSide',!back],['realmBackSide',back]]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}
 realmCanvas.classList.toggle('realm-back-preview',back);
 realmCanvas.setAttribute('aria-label','Live Realm '+realmSide+' preview');
 $('realmExport').textContent='Export Realm '+(back?'Back':'Front')+' PNG';
 setValue('realmCount',realmData().locations.length);
 $('realmDimensions').textContent=(back?'Back':realmData().locations.length+' location'+(realmData().locations.length===1?'':'s'))+' · 4500 × 1275 px';
 if(back)setValue('realmQuote',realmData().back.quote);
 else{refreshRealmAppearance();selectRealmPanel(realmSelected)}
 renderCurrentRealm();realmDrawSelection()
}
function switchRealmSide(side){if(loading||page!=='realm'||side===realmSide)return;realmSide=side;showRealm()}
$('realmFrontSide').addEventListener('click',()=>switchRealmSide('front'));
$('realmBackSide').addEventListener('click',()=>switchRealmSide('back'));
$('realmQuote').addEventListener('input',()=>{realmData().back.quote=val('realmQuote');realmChange()});
function reorderRealm(from,to){const ls=realmData().locations;if(from<0||to<0||to>=ls.length||from===to)return;ls.splice(to,0,ls.splice(from,1)[0]);selectRealmPanel(realmSelected);realmChange()}
async function uploadRealmArtwork(file){
 if(!file)return;const pid=project.id,panel=selectedRealmArt(),token=++realmUploadToken;
 try{$('realmArtworkStatus').textContent='Loading artwork…';const url=await readImageFile(file),im=await imageFromURL(url);if(pid!==project.id||token!==realmUploadToken||!(panel===realmData().portrait||realmData().locations.includes(panel)))return;panel.art=putAsset(url,im);if(panel===selectedRealmArt())$('realmArtworkStatus').textContent='Artwork loaded.';realmChange()}catch(e){if(pid===project.id){$('realmArtworkStatus').textContent=e.message;reportError(e)}}
}
async function uploadRealmOrnament(file){
 if(!file||!realmData().ornament)return;const pid=project.id,o=realmData().ornament;
 try{const url=await readImageFile(file),im=await imageFromURL(url);if(pid!==project.id||o!==realmData().ornament)return;const mask=cropOrnamentMask(im,true);o.asset=putAsset(mask.toDataURL('image/png'),mask);o.ornamentMode='custom';o.autoOrnamentTrim=true;refreshRealmAppearance();realmChange()}catch(e){$('realmOrnamentStatus').textContent=e.message;reportError(e)}
}
async function exportRealm(){
 if(loading||!ready)return;commit();busy('Exporting Realm','Rendering 4500 × 1275 pixel board…');
 try{const target=smallCanvas(REALM_W,REALM_H),back=realmSide==='back';renderCurrentRealm(target);const bytes=await canvasPNG(target);downloadBlob(new Blob([bytes],{type:'image/png'}),safeName(project.name,'villain')+(back?'-Realm-Back.png':'-Realm.png'));toast('Realm '+(back?'back':'front')+' exported.')}catch(e){reportError(e)}finally{endBusy()}
}
$('realmCanvas').addEventListener('click',e=>{if(realmSide==='back')return;const rect=realmCanvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*REALM_W;if(x<REALM_PORTRAIT_W)selectRealmPanel('portrait');else{const i=Math.min(realmData().locations.length-1,Math.max(0,Math.floor((x-REALM_PORTRAIT_W)/realmPanelWidth())));selectRealmPanel(realmData().locations[i].id)}});
window.addEventListener('resize',realmDrawSelection);
$('realmCount').addEventListener('change',()=>{const ls=realmData().locations,n=bounded(val('realmCount'),1,8,ls.length);if(n<ls.length&&!confirm('Remove the last '+(ls.length-n)+' location(s)? Their artwork and action settings will be removed from the Realm.')){setValue('realmCount',ls.length);return}while(ls.length<n)ls.push(defaultRealmLocation(ls.length));if(ls.length>n)ls.splice(n);showRealm();realmChange()});
$('realmMoveLeft').addEventListener('click',()=>{const i=realmData().locations.indexOf(selectedRealmLocation());reorderRealm(i,i-1)});
$('realmMoveRight').addEventListener('click',()=>{const i=realmData().locations.indexOf(selectedRealmLocation());reorderRealm(i,i+1)});
for(const [id,key] of [['realmObjective','objective'],['realmUpperLabel','upperLabel'],['realmLowerLabel','lowerLabel']])$(id).addEventListener('input',()=>{realmData()[key]=val(id);realmChange()});
$('realmName').addEventListener('input',()=>{project.name=val('realmName');realmChange()});
$('realmLocationName').addEventListener('input',()=>{const l=selectedRealmLocation();if(l){l.name=val('realmLocationName');refreshRealmTabs();realmChange()}});
$('realmSubtitle').addEventListener('input',()=>{const l=selectedRealmLocation();if(l){l.subtitle=val('realmSubtitle');realmChange()}});
$('realmLocked').addEventListener('change',()=>{const l=selectedRealmLocation();if(l){l.locked=$('realmLocked').checked;realmChange()}});
for(const [id,key] of [['realmAddUpper','upper'],['realmAddLower','lower']])$(id).addEventListener('click',()=>{const l=selectedRealmLocation();if(l){l[key].push('Play a Card');refreshRealmActionRows();realmChange()}});
$('realmArtwork').addEventListener('change',()=>uploadRealmArtwork($('realmArtwork').files?.[0]));
$('realmClearArt').addEventListener('click',()=>{selectedRealmArt().art=null;$('realmArtwork').value='';$('realmArtworkStatus').textContent='Artwork removed.';realmChange()});
for(const [id,key] of [['realmZoom','zoom'],['realmX','x'],['realmY','y']])$(id).addEventListener('input',()=>{selectedRealmArt()[key]=val(id);realmChange()});
$('realmOverrideColors').addEventListener('change',()=>{realmData().colors=$('realmOverrideColors').checked?{...effectiveRealmColors()}:null;refreshRealmAppearance();refreshRealmActionRows();realmChange()});
for(const [id,key] of [['realmBg','bg'],['realmGold','gold'],['realmInk','ink']])$(id).addEventListener('input',()=>{if(realmData().colors){realmData().colors[key]=val(id);if(key==='gold'||key==='bg')refreshRealmActionRows();realmChange()}});
for(const [id,key,field] of [['realmUpperColor','upperBackground','color'],['realmUpperOpacity','upperBackground','opacity']])$(id).addEventListener('input',()=>{realmData()[key][field]=field==='opacity'?Number(val(id)):val(id);if(field==='opacity')$(id+'Value').textContent=val(id)+'%';realmChange()});
$('realmOverrideOrnament').addEventListener('change',()=>{realmData().ornament=$('realmOverrideOrnament').checked?{...effectiveRealmOrnament()}:null;refreshRealmAppearance();realmChange()});
for(const [id,key] of [['realmOrnamentMode','ornamentMode'],['realmOrnamentOrientation','ornamentOrientation'],['realmOrnamentSize','ornamentSize'],['realmOrnamentInset','ornamentInset'],['realmOrnamentCutH','ornamentCutH'],['realmOrnamentCutV','ornamentCutV']])$(id).addEventListener('input',()=>{const o=realmData().ornament;if(!o)return;o[key]=val(id);if(key==='ornamentMode')o.autoOrnamentTrim=true;if(key==='ornamentCutH'||key==='ornamentCutV')o.separateInnerTrim=false;refreshRealmAppearance();realmChange()});
$('realmAutoOrnamentTrim').addEventListener('change',()=>{if(realmData().ornament){realmData().ornament.autoOrnamentTrim=$('realmAutoOrnamentTrim').checked;refreshRealmAppearance();realmChange()}});
$('realmOrnamentUpload').addEventListener('change',()=>uploadRealmOrnament($('realmOrnamentUpload').files?.[0]));
$('realmExport').addEventListener('click',exportRealm);

