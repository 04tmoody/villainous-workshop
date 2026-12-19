// The five standard colors are from the supplied Mod Submission Charter.
const standardTypes = [
  {name:'Ally', plural:'Allies', color:'#de0022'},
  {name:'Hero', plural:'Heroes', color:'#e68c0a'},
  {name:'Item', plural:'Items', color:'#45afe6'},
  {name:'Effect', plural:'Effects', color:'#7ac424'},
  {name:'Condition', plural:'Conditions', color:'#d3568d'}
];
const typeStorageKey='villainous-maker-custom-types-v1';
const validColor=s=>/^#[0-9a-f]{6}$/i.test(s);
function validTypeName(s){return typeof s==='string'&&s.length>0&&s.length<=40&&!/[\n\r/*]/.test(s)}
function inferPlural(name){
  if(/[^aeiou]y$/i.test(name))return name.slice(0,-1)+'ies';
  if(/(?:s|x|z|ch|sh)$/i.test(name))return name+'es';
  return name+'s';
}
function loadCustomTypes(){
  try {
    const saved=JSON.parse(localStorage.getItem(typeStorageKey)||'[]');
    if(!Array.isArray(saved))return [];
    const used=new Set(standardTypes.flatMap(t=>[t.name.toLowerCase(),t.plural.toLowerCase()]));
    return saved.slice(0,60).filter(t=>{
      if(!t||!validTypeName(t.name)||!validTypeName(t.plural)||!validColor(t.color))return false;
      const a=t.name.toLowerCase(),b=t.plural.toLowerCase();
      if(used.has(a)||used.has(b))return false;
      used.add(a);used.add(b);t.doubleType=!!t.doubleType;return true;
    });
  } catch{return []}
}
let customTypes=[];
function allTypes(){return [...standardTypes,...customTypes]}
function typeByName(name){return allTypes().find(t=>t.name===name)}
function saveCustomTypes(){workshopTypesChanged()}
function element(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e}
function setupTypeSelectors(){
  for(const id of ['type','secondaryType']){
    const select=$(id),old=select.value;
    select.replaceChildren();
    if(id==='secondaryType'){const option=element('option',null,'None');option.value='';select.append(option)}
    for(const t of allTypes()){const option=element('option',null,t.name);option.value=t.name;select.append(option)}
    select.value=allTypes().some(t=>t.name===old)?old:id==='type'?'Ally':'';
  }
}
function renderTypeControls(){
  const standards=$('standardTypes');standards.replaceChildren();
  for(const t of standardTypes){
    const badge=element('div','swatch'),dot=element('span','swatch-dot');
    dot.style.background=t.color;badge.title=t.color;badge.append(dot,element('span',null,t.name));standards.append(badge);
  }
  const list=$('customTypeList');list.replaceChildren();
  const doubleTypes=element('input');doubleTypes.type='checkbox';doubleTypes.checked=!!globalThis.project?.settings?.allowDoubleCardTypes;doubleTypes.setAttribute('aria-label','Enable double card types');
  doubleTypes.addEventListener('change',()=>{if(!globalThis.project)return;project.settings.allowDoubleCardTypes=doubleTypes.checked;updateDoubleTypeControls();dirty();draw();typeStatus(doubleTypes.checked?'Double card types enabled.':'Double card types disabled.')});
  const doubleTypesLabel=element('label','checkline');doubleTypesLabel.append(doubleTypes,element('span',null,'Enable double card types'));list.append(doubleTypesLabel);
  for(const t of customTypes){
    const row=element('div','custom-type-row'),names=element('div','type-names',t.name);
    names.append(element('small',null,'Plural: '+t.plural));
    const color=element('input');color.type='color';color.value=t.color;color.setAttribute('aria-label','Color for '+t.name);
    color.addEventListener('change',()=>{
      if(allTypes().some(other=>other!==t&&other.color.toLowerCase()===color.value.toLowerCase())){color.value=t.color;typeStatus('Choose a distinct color for '+t.name+'.',true);return}
      t.color=color.value;saveCustomTypes();typeStatus('Updated '+t.name+'.');draw()
    });
    const remove=element('button','secondary','Remove');remove.type='button';remove.addEventListener('click',()=>{
      customTypes=customTypes.filter(x=>x!==t);saveCustomTypes();setupTypeSelectors();renderTypeControls();draw();
      typeStatus('Removed '+t.name+'.');
    });
    row.append(names,color,remove);list.append(row);
  }
}
function typeStatus(s,error=false){$('customTypeStatus').textContent=s;$('customTypeStatus').className=error?'error':''}
function addCustomType(){
  let name=val('customTypeName').trim().replace(/\s+/g,' '),plural=val('customTypePlural').trim().replace(/\s+/g,' ');
  if(name===''){typeStatus('Enter a type name.',true);return}
  name=name[0].toUpperCase()+name.slice(1);
  if(!plural)plural=inferPlural(name);else plural=plural[0].toUpperCase()+plural.slice(1);
  const color=val('customTypeColor');
  const used=new Set(allTypes().flatMap(t=>[t.name.toLowerCase(),t.plural.toLowerCase()]));
  if(!validTypeName(name)||!validTypeName(plural)||used.has(name.toLowerCase())||used.has(plural.toLowerCase())){
    typeStatus('Choose distinct type names without slashes or asterisks.',true);return;
  }
  if(!validColor(color)){typeStatus('Choose a valid color.',true);return}
  if(allTypes().some(t=>t.color.toLowerCase()===color.toLowerCase())){typeStatus('Choose a color different from the other card types.',true);return}
  if(customTypes.length>=60){typeStatus('Remove a custom type before adding another.',true);return}
  customTypes.push({name,plural,color,doubleType:false});saveCustomTypes();setupTypeSelectors();renderTypeControls();
  $('customTypeName').value='';$('customTypePlural').value='';typeStatus(name+' added to both type menus and automatic highlighting.');draw();
}
$('addCustomType').addEventListener('click',addCustomType);
$('customTypeName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addCustomType()}});
$('customTypePlural').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addCustomType()}});
setupTypeSelectors();renderTypeControls();
typeStatus('Enable double card types to show the optional second type field.');
function updateDoubleTypeControls(){const enabled=!!globalThis.project?.settings?.allowDoubleCardTypes,select=$('secondaryType');if(!select)return;select.hidden=!enabled;if(select.previousElementSibling?.tagName==='LABEL')select.previousElementSibling.hidden=!enabled}
function selectedTypes(){
  return [...new Set([val('type'),globalThis.project?.settings?.allowDoubleCardTypes?val('secondaryType'):''].filter(Boolean))].map(typeByName).filter(Boolean);
}
