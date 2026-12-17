// Additional decks use stable IDs so renaming a deck never disconnects cards or assets.
function isBuiltinDeck(id){return BUILTIN_DECKS.includes(id)}
function deckIds(p=project){return Object.keys(p.decks).filter(id=>isBuiltinDeck(id)||/^deck-[a-zA-Z0-9-]{1,100}$/.test(id))}
function deckName(id,p=project){return BUILTIN_DECK_NAMES[id]||p.decks[id]?.name||'Additional deck'}
function deckMode(id,p=project){return id==='fate'||(!isBuiltinDeck(id)&&p.decks[id]?.mode==='fate')?'fate':'villain'}
function baseDeck(name,mode,target){return {name,mode,target,cards:[],colors:null,ornament:null}}
function extraBack(){return {layers:[],colors:null,ornament:null,independent:false,initialized:false}}
function validDeckName(name,exclude=null,p=project){const n=String(name||'').trim();return n.length>0&&n.length<=80&&!deckIds(p).some(id=>id!==exclude&&deckName(id,p).normalize('NFC').toLowerCase()===n.normalize('NFC').toLowerCase())}
function uniqueDeckName(name,p){const stem=(String(name||'').trim().slice(0,80)||'Additional deck');let n=stem,i=2;while(!validDeckName(n,null,p)){const suffix=' ('+(i++)+')';n=stem.slice(0,80-suffix.length)+suffix}return n}
function makeCustomDeck(name,mode='villain',target=15){
 if(!validDeckName(name))throw new Error('Choose a unique, non-empty deck name.');
 const id='deck-'+uid();project.decks[id]=baseDeck(name.trim(),mode==='fate'?'fate':'villain',bounded(target,1,999,15));project.backs[id]=extraBack();resetBackHistoryForDecks();dirty();return id
}
function resetBackHistoryForDecks(){backUndoStack=[];backRedoStack=[];backHistoryGroup=null;backDrag=null;backUploadEpoch++}
function editCustomDeck(id,name,mode,target){
 if(isBuiltinDeck(id)||!Object.hasOwn(project.decks,id))throw new Error('Choose an additional deck.');
 if(!validDeckName(name,id))throw new Error('Choose a unique, non-empty deck name.');
 const d=project.decks[id];d.name=name.trim();d.mode=mode==='fate'?'fate':'villain';d.target=bounded(target,1,999,d.target);dirty()
}
function deleteExtraDeck(id){
 if(isBuiltinDeck(id)||!Object.hasOwn(project.decks,id))return false;
 delete project.decks[id];delete project.backs[id];resetBackHistoryForDecks();dirty();return true
}
