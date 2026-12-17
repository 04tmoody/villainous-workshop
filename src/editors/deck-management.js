function fillDeckSelect(select,ids,placeholder=null,chosen=''){
 select.replaceChildren();if(placeholder!==null){const o=element('option',null,placeholder);o.value='';select.append(o)}
 for(const id of ids){const o=element('option',null,deckName(id));o.value=id;select.append(o)}select.value=ids.includes(chosen)?chosen:(placeholder!==null?'':ids[0]||'')
}
function customDeckNav(which){
 const select=$('navExtraDecks'),extras=deckIds().filter(id=>!isBuiltinDeck(id));select.hidden=!extras.length;
 const active=extras.includes(which);fillDeckSelect(select,extras,'Additional decks',active?which:'');select.classList.toggle('active',active)
}
function currentNavigationDeck(){
 if(deckIds().includes(page))return page;
 if(['card','deckSettings','back'].includes(page))return currentDeck;
 return page
}
function safeDeckFolder(deck,used){
 const base=deckName(deck).normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu,'_').trim().replace(/^[ ._]+|[ ._]+$/g,'').slice(0,80)||'Deck';
 let name=base,i=2;while(used.has(name.toLowerCase()))name=base+' ('+(i++)+')';used.add(name.toLowerCase());return name+'/'
}
let deckBeingEdited=null,cardBeingMoved=null;
function openDeckDetails(id=null){
 if(loading)return;commit();deckBeingEdited=id;
 const d=id&&project.decks[id];$('deckDetailsTitle').textContent=d?'Manage deck':'Add deck';$('saveDeckDetails').textContent=d?'Save changes':'Create deck';$('deleteCustomDeck').hidden=!d||isBuiltinDeck(id);
 setValue('customDeckName',d?deckName(id):'');setValue('customDeckMode',d?deckMode(id):'villain');setValue('customDeckTarget',d?d.target:15);
 $('customDeckName').disabled=!!d&&isBuiltinDeck(id);$('customDeckMode').disabled=!!d&&isBuiltinDeck(id);$('deckDetailsError').hidden=true;
 $('deckDetailsDialog').showModal();$('customDeckName').focus()
}
$('addCustomDeck').addEventListener('click',()=>openDeckDetails());
$('manageDeck').addEventListener('click',()=>openDeckDetails(currentDeck));
$('cancelDeckDetails').addEventListener('click',()=>$('deckDetailsDialog').close());
$('deckDetailsForm').addEventListener('submit',e=>{
 e.preventDefault();try{
  let id=deckBeingEdited;
  if(id&&isBuiltinDeck(id)){project.decks[id].target=bounded(val('customDeckTarget'),1,999,project.decks[id].target);dirty()}
  else if(id)editCustomDeck(id,val('customDeckName'),val('customDeckMode'),val('customDeckTarget'));
  else id=makeCustomDeck(val('customDeckName'),val('customDeckMode'),val('customDeckTarget'));
  $('deckDetailsDialog').close();navigate(id)
 }catch(err){$('deckDetailsError').textContent=err.message;$('deckDetailsError').hidden=false}
});
$('deleteCustomDeck').addEventListener('click',()=>{
 const id=deckBeingEdited;if(!id||isBuiltinDeck(id)||!project.decks[id])return;const d=project.decks[id];
 if(!confirm('Delete “'+deckName(id)+'” and its '+d.cards.length+' card design'+(d.cards.length===1?'':'s')+' ('+deckCount(id)+' total cards), plus its card back? This cannot be undone.'))return;
 $('deckDetailsDialog').close();deleteExtraDeck(id);navigate('home')
});
$('navExtraDecks').addEventListener('change',()=>{const id=val('navExtraDecks');if(project.decks[id])navigate(id)});
function performMoveCard(deck,id,to){
 const card=cardById(deck,id);if(!card||!to||to===deck||!Object.hasOwn(project.decks,to))return;
 project.decks[deck].cards=project.decks[deck].cards.filter(c=>c.id!==id);project.decks[to].cards.push(card);dirty();updateHeader();showDeck(deck);toast('Moved to '+deckName(to)+'.')
}
function moveCard(deck,id){
 const card=cardById(deck,id);if(!card)return;const destinations=deckIds().filter(d=>d!==deck);
 if(destinations.length===1){performMoveCard(deck,id,destinations[0]);return}
 cardBeingMoved={deck,id};$('moveDeckCardName').textContent=labelCard(card);fillDeckSelect($('moveDeckDestination'),destinations,'Choose destination');$('moveDeckDialog').showModal()
}
$('cancelMoveDeck').addEventListener('click',()=>$('moveDeckDialog').close());
$('moveDeckForm').addEventListener('submit',e=>{e.preventDefault();const to=val('moveDeckDestination'),m=cardBeingMoved;if(!m||!to||!project.decks[to])return;$('moveDeckDialog').close();cardBeingMoved=null;performMoveCard(m.deck,m.id,to)});
$('backExtraDecks').addEventListener('change',()=>{const id=val('backExtraDecks');if(project.decks[id])backSwitchDeck(id)});

