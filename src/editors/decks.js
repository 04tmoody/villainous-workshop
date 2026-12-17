function deckCount(deck){return project.decks[deck].cards.reduce((n,c)=>n+c.quantity,0)}
function composition(deck){const counts=new Map();for(const c of project.decks[deck].cards){for(const t of new Set([c.type,c.secondaryType].filter(Boolean)))counts.set(t,(counts.get(t)||0)+c.quantity)}return [...counts].sort((a,b)=>b[1]-a[1])}
function statsInto(node,deck){const line=element('div','stats-line');const counts=composition(deck);
 if(!counts.length)line.append(element('span','tile-meta','No cards yet'));
 for(const [name,count] of counts){const pill=element('div','stat-pill'),dot=element('span','stat-dot');dot.style.background=typeByName(name)?.color||'#948675';pill.append(dot,element('span',null,count+' '+(count===1?name:typeByName(name)?.plural||inferPlural(name))));line.append(pill)}
 node.append(line);if(project.decks[deck].cards.some(c=>c.secondaryType))node.append(element('small',null,'Dual-type cards count toward both types.'));
}
function progressInto(node,deck){const n=deckCount(deck),target=project.decks[deck].target,bar=element('div','progress'+(n>target?' over':'')),fill=element('div');fill.style.width=Math.min(100,100*n/target)+'%';bar.append(fill);node.append(bar,element('small',null,n+' / '+target+' cards'+(n>target?' · '+(n-target)+' over target':n===target?' · complete':'')))}
function updateHeader(){const name=project.name.trim()||'Untitled villain';$('projectHeading').textContent=name;$('overviewTitle').textContent=name;$('navVillain').textContent='Villain Deck · '+deckCount('villain')+'/'+project.decks.villain.target;$('navFate').textContent='Fate Deck · '+deckCount('fate')+'/'+project.decks.fate.target;const n=project.realm.locations.length;$('realmOverviewInfo').textContent=n+' location'+(n===1?'':'s');$('navRealm').textContent='Realm · '+n;customDeckNav(currentNavigationDeck())}
function showOverview(){const root=$('overviewDecks');root.replaceChildren();for(const deck of deckIds()){const box=element('div','deck-box');box.append(element('h3',null,deckName(deck)),element('p',null,project.decks[deck].cards.length+' unique card designs'));progressInto(box,deck);statsInto(box,deck);const actions=element('div','actions');actions.append(newButton('Open '+deckName(deck),'',()=>navigate(deck)),newButton('New card','secondary',()=>addCard(deck)),newButton('Edit card back','secondary',()=>openCardBack(deck)));box.append(actions);root.append(box)}}
let dragId=null,thumbFrame=0,galleryDeck=null;
const galleryState={query:'',filter:'all',sort:'order',view:'grid'};
function setupGalleryControls(deck){
 const filter=$('deckFilter'),old=galleryState.filter;filter.replaceChildren();filter.append(element('option',null,'All cards'));filter.lastChild.value='all';
 const types=[...new Set(project.decks[deck].cards.flatMap(c=>[c.type,c.secondaryType].filter(Boolean)))].sort((a,b)=>a.localeCompare(b));
 for(const type of types){const option=element('option',null,type);option.value='type:'+type;filter.append(option)}
 for(const [value,label] of [['dual','Dual-type cards'],['art','With artwork'],['no-art','Without artwork']]){const option=element('option',null,label);option.value=value;filter.append(option)}
 filter.value=[...filter.options].some(o=>o.value===old)?old:'all';$('deckSearch').value=galleryState.query;$('deckSort').value=galleryState.sort;$('deckViewMode').value=galleryState.view;
}
function galleryCards(deck){
 const d=project.decks[deck],query=galleryState.query.trim().toLocaleLowerCase(),filter=galleryState.filter;
 let cards=d.cards.map((card,index)=>({card,index})).filter(({card})=>{
  if(query&&!((labelCard(card)+' '+(card.rules||'')).toLocaleLowerCase().includes(query)))return false;
  if(filter==='dual'&&!card.secondaryType)return false;if(filter==='art'&&!card.art)return false;if(filter==='no-art'&&card.art)return false;if(filter.startsWith('type:')&&!([card.type,card.secondaryType].includes(filter.slice(5))))return false;return true;
 });
 const compare=(a,b)=>{const x=a.card,y=b.card;switch(galleryState.sort){case'name':return labelCard(x).localeCompare(labelCard(y));case'name-desc':return labelCard(y).localeCompare(labelCard(x));case'type':return (x.type||'').localeCompare(y.type||'')||labelCard(x).localeCompare(labelCard(y));case'quantity-desc':return y.quantity-x.quantity||a.index-b.index;case'quantity-asc':return x.quantity-y.quantity||a.index-b.index;default:return a.index-b.index}};
 return cards.sort(compare).map(item=>item.card);
}
function updateGalleryStatus(deck,count){const total=project.decks[deck].cards.length,physical=deckCount(deck),parts=[count+' of '+total+' designs'];if(count!==total)parts.push('matching');parts.push('· '+physical+' total cards');$('deckGalleryStatus').textContent=parts.join(' ');$('deckHint').textContent=(galleryState.sort==='order'&&!galleryState.query&&galleryState.filter==='all')?'Drag cards to reorder. Each quantity contributes to the deck total.':'Clear search and filters, then choose Deck order to reorder cards.'}
function showDeck(deck){if(galleryDeck!==deck){galleryDeck=deck;Object.assign(galleryState,{query:'',filter:'all',sort:'order',view:'grid'})}currentDeck=deck;$('deckTitle').textContent=deckName(deck);const n=deckCount(deck),d=project.decks[deck];$('deckProgress').textContent=n+' / '+d.target+' cards · '+d.cards.length+' unique designs'+(n>d.target?' · over target':'');const stats=$('deckStats');stats.replaceChildren();progressInto(stats,deck);statsInto(stats,deck);setupGalleryControls(deck);
 const grid=$('cardGrid');grid.className='card-grid '+(galleryState.view==='grid'?'':galleryState.view);grid.replaceChildren();const visible=galleryCards(deck);updateGalleryStatus(deck,visible.length);const generation=++renderGeneration;let tasks=[];
 for(const card of visible){
  const tile=element('article','card-tile');const reorderable=galleryState.sort==='order'&&!galleryState.query&&galleryState.filter==='all';tile.draggable=reorderable;tile.dataset.cardId=card.id;
  const open=newButton('','open-preview',()=>openCard(deck,card.id)),img=element('img','card-thumbnail');img.alt=labelCard(card);img.loading='lazy';open.setAttribute('aria-label','Edit '+labelCard(card));open.append(img);
  const h=element('h3',null,labelCard(card)),meta=element('div','tile-meta',[card.type,card.secondaryType].filter(Boolean).join(' / ')||'No type');
  const buttons=element('div','tile-actions'),q=element('input','qty');q.type='number';q.min='1';q.max='999';q.value=card.quantity;q.setAttribute('aria-label','Quantity for '+labelCard(card));
  q.addEventListener('change',()=>{card.quantity=bounded(q.value,1,999,1);dirty();updateHeader();showDeck(deck)});
  buttons.append(element('label',null,'Qty'),q,newButton('Copy','secondary',()=>duplicateCard(deck,card.id)),newButton('Move','secondary',()=>moveCard(deck,card.id)),newButton('Delete','secondary',()=>deleteCard(deck,card.id)));
  if(reorderable)tile.addEventListener('dragstart',e=>{dragId=card.id;tile.classList.add('dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',card.id)});
  tile.addEventListener('dragend',()=>{dragId=null;tile.classList.remove('dragging')});
  tile.addEventListener('dragover',e=>{if(reorderable&&dragId&&dragId!==card.id){e.preventDefault();tile.classList.add('drag-over')}});
  tile.addEventListener('dragleave',()=>tile.classList.remove('drag-over'));
  tile.addEventListener('drop',e=>{if(!reorderable)return;e.preventDefault();tile.classList.remove('drag-over');const from=d.cards.findIndex(c=>c.id===dragId),to=d.cards.findIndex(c=>c.id===card.id);if(from>=0&&to>=0&&from!==to){d.cards.splice(to,0,d.cards.splice(from,1)[0]);dirty();showDeck(deck)}});
  tile.append(open,h,meta,buttons);grid.append(tile);tasks.push([card,img]);
 }
 if(visible.length||!d.cards.length){const empty=newButton('','empty-card',()=>addCard(deck));empty.append(element('span',null,'+'),element('strong',null,'New card'));grid.append(empty)}else grid.append(element('p','gallery-empty','No cards match the current search or filters.'));
 // Render existing assets on demand, in small batches, without changing editor fields.
 function batch(){if(generation!==renderGeneration||page!==deck)return;for(let i=0;i<3&&tasks.length;i++){const [card,img]=tasks.shift();try{img.src=thumbnail(deck,card)}catch(e){console.warn(e)}}if(tasks.length)requestAnimationFrame(batch)}
 if(ready)requestAnimationFrame(batch);
}
function refreshGallery(){if(project&&deckIds().includes(currentDeck))showDeck(currentDeck)}
for(const id of ['deckSearch','deckFilter','deckSort','deckViewMode'])$(id).addEventListener(id==='deckSearch'?'input':'change',()=>{galleryState.query=val('deckSearch');galleryState.filter=val('deckFilter');galleryState.sort=val('deckSort');galleryState.view=val('deckViewMode');refreshGallery()});
$('clearDeckGallery').addEventListener('click',()=>{Object.assign(galleryState,{query:'',filter:'all',sort:'order'});refreshGallery();$('deckSearch').focus()});
function addCard(deck){if(loading)return;commit();const card=defaultCard(deck);project.decks[deck].cards.push(card);dirty();openCard(deck,card.id)}
function duplicateCard(deck,id){const card=cardById(deck,id);if(!card)return;const clone=copy(card);clone.id=uid();const index=project.decks[deck].cards.indexOf(card);project.decks[deck].cards.splice(index+1,0,clone);dirty();updateHeader();showDeck(deck)}
function deleteCard(deck,id){const card=cardById(deck,id);if(!card||!confirm('Delete “'+labelCard(card)+'” and all '+card.quantity+' copies?'))return;project.decks[deck].cards=project.decks[deck].cards.filter(c=>c.id!==id);dirty();updateHeader();showDeck(deck)}

