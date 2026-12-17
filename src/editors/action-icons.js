// The action artwork is loaded from the individually supplied PSD layers.
// The Gain Power icons include their individual PSD numeral layers.
const actionDefs=[
  {name:'Activate',key:'actionActivate',aliases:['Activate an Ability']},
  {name:'Discard Cards',key:'actionDiscard',aliases:['Discard']},
  {name:'Fate',key:'actionFate'},
  {name:'Move a Hero',key:'actionMoveHero',aliases:['Move Hero']},
  {name:'Move an Item or Ally',key:'actionMoveAlly',aliases:['Move Item or Ally','Move an Ally or Item','Move Ally or Item']},
  {name:'Play a Card',key:'actionPlay',aliases:['Play Card']},
  {name:'Vanquish',key:'actionVanquish'},
  ...[1,2,3].map(n=>({name:'Gain '+n+' Power',key:'actionGain'+n}))
];
const activationMarker='Activate Ability',customActions=new Map(),actionTintCache=new Map(),actionStorageKey='villainous-maker-custom-actions-v1';
let pendingActionLoads=Promise.resolve();
const actionKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
function findAction(name){
  const key=actionKey(name),base=actionDefs.find(a=>actionKey(a.name)===key||(a.aliases||[]).some(x=>actionKey(x)===key));
  return customActions.get(base?actionKey(base.name):key)||base||null;
}
function actionMask(action){
  if(action.mask)return action.mask;
  if(action.key&&layers[action.key])return layers[action.key];
  return null;
}
function actionAspect(action){
  const mask=actionMask(action);
  return mask?(mask.naturalWidth||mask.width)/(mask.naturalHeight||mask.height):1;
}
function drawAction(action,x,y,w,h){
  const mask=actionMask(action),color=val('gold');
  if(!mask){
    // Original temporary label, not a reproduction of a missing icon.
    g.save();g.lineWidth=Math.max(1,h/44);g.strokeStyle=color;
    g.strokeRect(x+w*.08,y+h*.08,w*.84,h*.84);
    text(action.placeholder?'+'+action.placeholder:'?',x+w/2,y+h/2,h*.45,color,bodyFont,true);g.restore();return;
  }
  let cached=actionTintCache.get(mask);
  if(!cached||cached.color!==color){
    const tmp=smallCanvas(mask.naturalWidth||mask.width,mask.naturalHeight||mask.height),t=tmp.getContext('2d');
    t.drawImage(mask,0,0);t.globalCompositeOperation='source-in';t.fillStyle=color;t.fillRect(0,0,tmp.width,tmp.height);
    cached={color,canvas:tmp};actionTintCache.set(mask,cached);
  }
  g.drawImage(cached.canvas,x,y,w,h);
}
function saveCustomActions(){workshopActionsChanged();return true}
function loadCustomActions(){
  let saved;try{saved=JSON.parse(localStorage.getItem(actionStorageKey)||'[]')}catch{return Promise.resolve()}
  if(!Array.isArray(saved))return Promise.resolve();
  return Promise.all(saved.slice(0,40).map(a=>new Promise(resolve=>{
    if(!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>60||/[\[\]\r\n]/.test(a.name)||actionKey(a.name)===actionKey(activationMarker)||typeof a.url!=='string'||!a.url.startsWith('data:image/png;base64,')){resolve();return}
    const im=new Image();im.onload=()=>{
      try{
        const old=findAction(a.name),name=old?.name||a.name,key=actionKey(name);
        if(!customActions.has(key))customActions.set(key,{name,mask:cropOrnamentMask(im,true),custom:true});
      }catch{}resolve();
    };
    im.onerror=resolve;im.src=a.url;
  }))).then(()=>{updateActionControls();draw()});
}
function updateActionControls(){
  const select=$('actionInsert'),old=select.value;select.replaceChildren();
  const choices=[...actionDefs.map(a=>findAction(a.name)),...Array.from(customActions.values()).filter(a=>!actionDefs.some(d=>actionKey(d.name)===actionKey(a.name))),{name:activationMarker}];
  for(const a of choices){
    const o=element('option',null,a.name+(a.placeholder?' (temporary icon)':''));o.value=a.name;select.append(o);
  }
  select.value=choices.some(x=>x.name===old)?old:'Activate';
  const list=$('customActionList');list.replaceChildren();
  for(const [key,a] of customActions){
    const row=element('div','custom-action-row'),remove=element('button','secondary','Remove');
    remove.type='button';remove.addEventListener('click',()=>{actionTintCache.delete(a.mask);customActions.delete(key);saveCustomActions();updateActionControls();draw()});
    row.append(element('span',null,a.name),remove);list.append(row);
  }
}
function actionStatus(msg,error=false){$('customActionStatus').textContent=msg;$('customActionStatus').className=error?'error':''}
let customActionUploadVersion=0;
function addCustomAction(){
  const name=val('customActionName').trim().replace(/\s+/g,' '),file=$('customActionUpload').files?.[0];
  if(!name||name.length>60||/[\[\]\r\n]/.test(name)||actionKey(name)===actionKey(activationMarker)){actionStatus('Enter a valid action name other than Activate Ability.',true);return}
  if(!file){actionStatus('Choose a transparent PNG, SVG or WebP.',true);return}
  const old=findAction(name),canonical=old?.name||name,key=actionKey(canonical);
  if(customActions.size>=40&&!customActions.has(key)){actionStatus('Remove a custom icon before adding another.',true);return}
  const generation=++customActionUploadVersion,im=new Image(),url=URL.createObjectURL(file);
  const cleanup=()=>URL.revokeObjectURL(url);
  im.onload=()=>{
    cleanup();if(generation!==customActionUploadVersion)return;
    try{
      let mask=cropOrnamentMask(im,true);
      if(Math.max(mask.width,mask.height)>384){const scale=384/Math.max(mask.width,mask.height),sm=smallCanvas(Math.max(1,Math.round(mask.width*scale)),Math.max(1,Math.round(mask.height*scale)));sm.getContext('2d').drawImage(mask,0,0,sm.width,sm.height);mask=sm;}
      const previous=customActions.get(key);if(previous)actionTintCache.delete(previous.mask);
      customActions.set(key,{name:canonical,mask,custom:true});
      $('customActionName').value='';$('customActionUpload').value='';
      updateActionControls();$('actionInsert').value=canonical;const saved=saveCustomActions();actionStatus(canonical+' is ready to insert.'+(saved?'':' Browser storage is unavailable or full; the icon lasts for this session.'));draw();
    }catch(e){actionStatus(e.message.replaceAll('ornament','icon'),true)}
  };
  im.onerror=()=>{cleanup();if(generation===customActionUploadVersion)actionStatus('Unable to read the icon image.',true)};
  im.src=url;
}
$('addCustomAction').addEventListener('click',addCustomAction);
$('insertAction').addEventListener('click',()=>{
  const input=$('rules'),start=input.selectionStart??input.value.length,end=input.selectionEnd??start,command='[['+val('actionInsert')+']]';
  input.value=input.value.slice(0,start)+command+input.value.slice(end);
  input.focus();input.setSelectionRange(start+command.length,start+command.length);draw();
});
updateActionControls();

