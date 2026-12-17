function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function canvasPNG(canvas){return new Promise((resolve,reject)=>canvas.toBlob(async b=>{if(!b)reject(new Error('Unable to render PNG.'));else resolve(new Uint8Array(await b.arrayBuffer()))},'image/png'))}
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
