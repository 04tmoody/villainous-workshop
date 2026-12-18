// Shared drag/drop and clipboard support for every image file input.
let lastImageInput=null;
function imageInputFiles(input,files){
 const images=[...files].filter(file=>file.type?.startsWith('image/'));
 if(!images.length)return false;
 const chosen=input.multiple?images:images.slice(0,1),transfer=new DataTransfer();
 chosen.forEach(file=>transfer.items.add(file));input.files=transfer.files;
 input.dispatchEvent(new Event('change',{bubbles:true}));return true
}
function imageClipboardFiles(event){
 const files=[];for(const item of event.clipboardData?.items||[]){if(item.kind==='file'){const file=item.getAsFile();if(file?.type?.startsWith('image/'))files.push(file)}}return files
}
function imageInputDragFiles(event){return [...event.dataTransfer?.files||[]].filter(file=>file.type?.startsWith('image/'))}
function imageInputDropURL(event){
 const transfer=event.dataTransfer,uri=transfer?.getData('text/uri-list')?.split(/\r?\n/).find(value=>value&&!value.startsWith('#'));
 if(uri)return uri.trim();
 const html=transfer?.getData('text/html'),match=html&&/<img[^>]+src=["']([^"']+)/i.exec(html);
 if(match?.[1])return new URL(match[1],location.href).href;
 const text=transfer?.getData('text/plain')?.trim();
 return /^https?:\/\//i.test(text||'')?text:null
}
function imageInputHasDropPayload(event){return imageInputDragFiles(event).length||!!imageInputDropURL(event)}
function imageInputForDrop(event){
 const target=event.target,found=target?.closest?.('input[type=file]');if(found)return found;
 const label=target?.closest?.('label'),id=label?.htmlFor;if(id)return document.getElementById(id);
 return lastImageInput
}
function imageInputDropStatus(input,message){let status=input.parentElement?.querySelector('.image-drop-status');if(!status){status=document.createElement('small');status.className='image-drop-status';input.insertAdjacentElement('afterend',status)}status.textContent=message}
async function imageInputDroppedFiles(input,event){
 const files=imageInputDragFiles(event);if(files.length){imageInputFiles(input,files);return true}
 const url=imageInputDropURL(event);if(!url)return false;
 try{const response=await fetch(url,{mode:'cors',credentials:'omit'});if(!response.ok)throw new Error('The image could not be downloaded.');const blob=await response.blob();if(!blob.type.startsWith('image/'))throw new Error('The dropped link is not a direct image.');const ext=blob.type.split('/')[1]?.replace('svg+xml','svg')||'img';imageInputFiles(input,[new File([blob],`dropped-image.${ext}`,{type:blob.type})]);return true}
 catch(error){imageInputDropStatus(input,'Unable to import that webpage image. Save the image first or use copy/paste instead.');return false}
}
function setupImageInputInteractions(){
 document.querySelectorAll('input[type=file]').forEach(input=>{
  if(input.dataset.imageInteractions)return;input.dataset.imageInteractions='true';
  const remember=()=>{lastImageInput=input};input.addEventListener('focus',remember);input.addEventListener('click',remember);
  input.addEventListener('dragenter',event=>{if(imageInputHasDropPayload(event)){event.preventDefault();input.classList.add('image-drop-active')}});
  input.addEventListener('dragover',event=>{if(imageInputHasDropPayload(event)){event.preventDefault();event.dataTransfer.dropEffect='copy';input.classList.add('image-drop-active')}});
  input.addEventListener('dragleave',()=>input.classList.remove('image-drop-active'));
  input.addEventListener('drop',event=>{if(!imageInputHasDropPayload(event))return;event.preventDefault();event.stopPropagation();input.classList.remove('image-drop-active');remember();void imageInputDroppedFiles(input,event)});
 });
}
document.addEventListener('paste',event=>{const files=imageClipboardFiles(event);if(!files.length||!lastImageInput)return;if(imageInputFiles(lastImageInput,files))event.preventDefault()});
window.addEventListener('dragover',event=>{if(!imageInputHasDropPayload(event))return;const input=imageInputForDrop(event);if(!input)return;event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='copy';input.classList.add('image-drop-active')},true);
window.addEventListener('drop',event=>{if(!imageInputHasDropPayload(event))return;const input=imageInputForDrop(event);if(!input){event.preventDefault();return}event.preventDefault();event.stopPropagation();input.classList.remove('image-drop-active');lastImageInput=input;void imageInputDroppedFiles(input,event)},true);
setupImageInputInteractions();
