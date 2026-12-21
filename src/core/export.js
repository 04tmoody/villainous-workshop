function pngCRC32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function png300DPI(bytes){if(bytes.length<33||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)return bytes;let p=8;const length=(bytes[p]<<24|bytes[p+1]<<16|bytes[p+2]<<8|bytes[p+3])>>>0;p+=4;const type=String.fromCharCode(...bytes.slice(p,p+4));if(type!=='IHDR')return bytes;p+=4+length+4;const data=new Uint8Array(9),ppm=Math.round(300/0.0254);data[0]=ppm>>>24;data[1]=ppm>>>16&255;data[2]=ppm>>>8&255;data[3]=ppm&255;data[4]=ppm>>>24;data[5]=ppm>>>16&255;data[6]=ppm>>>8&255;data[7]=ppm&255;data[8]=1;const typeBytes=new TextEncoder().encode('pHYs'),chunk=new Uint8Array(21),view=new DataView(chunk.buffer);view.setUint32(0,9);chunk.set(typeBytes,4);chunk.set(data,8);view.setUint32(17,pngCRC32(chunk.slice(4,17)));const out=new Uint8Array(bytes.length+chunk.length);out.set(bytes.slice(0,p),0);out.set(chunk,p);out.set(bytes.slice(p),p+chunk.length);return out}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function canvasPNG(canvas){return new Promise((resolve,reject)=>canvas.toBlob(async b=>{if(!b)reject(new Error('Unable to render PNG.'));else resolve(png300DPI(new Uint8Array(await b.arrayBuffer())))},'image/png'))}
// Deck exports contain one image per unique card design; quantities are in filenames.
function deckExportName(card,used){
 const title=(labelCard(card).normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,80)||'Card');
 const stem=card.quantity+'x '+title;
 let name=stem+'.png',suffix=2;
 // Two independently edited cards can share a title/quantity. Preserve both,
 // including on case-insensitive filesystems.
 while(used.has(name.toLowerCase()))name=stem+' ('+(suffix++)+').png';
 used.add(name.toLowerCase());return name;
}
async function exportCards(decks){
 if(loading||!ready)return;commit();
 const unique=decks.reduce((sum,d)=>sum+project.decks[d].cards.length,0);
 const physical=decks.reduce((sum,d)=>sum+deckCount(d),0);
 if(unique>3000){toast('Export at most 3,000 unique card designs at once.');return}
 busy('Exporting cards','Rendering card images…');
 try{
  const entries=[],usedFolders=new Set();
  for(const deck of decks){
   let index=1;const cards=project.decks[deck].cards,used=new Set();
   const folder=safeDeckFolder(deck,usedFolders);
   $('busyMessage').textContent=deckName(deck)+': card back';const backTarget=smallCanvas(W,H);renderCardBack(deck,backTarget);entries.push([folder+'Card_Back.png',await canvasPNG(backTarget)]);
   for(const card of cards){
    $('busyMessage').textContent=deckName(deck)+': '+labelCard(card)+' ('+index+++' / '+cards.length+')';
    renderCard(deck,card);const bytes=await canvasPNG(renderCanvas);
    entries.push([folder+deckExportName(card,used),bytes]);
    await new Promise(r=>setTimeout(r,0));
   }
  }
  downloadBlob(writeZip(entries),safeName(project.name,'villain')+(decks.length===1?'-'+(isBuiltinDeck(decks[0])?decks[0]:safeName(deckName(decks[0]),'deck')):'-all-cards')+'.zip');
  toast('Exported '+unique+' card designs and '+decks.length+' card back'+(decks.length===1?'':'s')+'.');
 }catch(e){reportError(e)}finally{endBusy()}
}
