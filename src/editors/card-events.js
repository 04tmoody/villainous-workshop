// Bind navigation and editing. The original DOM controls remain intact.
for(const [id,which] of [['navHome','home'],['navSettings','settings'],['navVillain','villain'],['navFate','fate'],['navRealm','realm'],['navTiles','tiles'],['openRealm','realm'],['openSettings','settings']])$(id).addEventListener('click',()=>navigate(which));
$('newProject').addEventListener('click',startNewProject);$('openProject').addEventListener('click',()=>$('projectFile').click());$('projectFile').addEventListener('change',()=>loadProjectFile($('projectFile').files?.[0]));$('saveProject').addEventListener('click',saveProjectFile);
$('exportAll').addEventListener('click',()=>exportCards(deckIds()));$('exportDeck').addEventListener('click',()=>exportCards([currentDeck]));$('addCard').addEventListener('click',()=>addCard(currentDeck));$('quickNewCard').addEventListener('click',()=>addCard(currentDeck));$('deckOverrides').addEventListener('click',()=>openDeckOverrides(currentDeck));$('backToDeck').addEventListener('click',()=>navigate(editorKind==='project'?'home':currentDeck));
$('cardJump').addEventListener('change',()=>openCard(currentDeck,val('cardJump')));
function stepCard(delta){const cards=project.decks[currentDeck].cards,i=cards.findIndex(c=>c.id===currentCardId);if(cards[i+delta])openCard(currentDeck,cards[i+delta].id)}
$('prevCard').addEventListener('click',()=>stepCard(-1));$('nextCard').addEventListener('click',()=>stepCard(1));
for(const id of [...CARD_KEYS,'quantity','autoHighlight',...Object.keys(defaultTypography()),'projectNameEdit','villainTargetEdit','fateTargetEdit','projectFateInk','bg','gold','ink',...ORNAMENT_KEYS,...ORNAMENT_FLAGS]){
 $(id).addEventListener('input',changedEditor);$(id).addEventListener('change',()=>{if(id==='ornamentMode'||id==='autoOrnamentTrim'||id==='separateInnerTrim'||id==='quantity'||id==='villainTargetEdit'||id==='fateTargetEdit')changedEditor()})
}
for(const id of ['type','secondaryType'])$(id).addEventListener('change',()=>{if(val('type')===val('secondaryType'))setValue('secondaryType','');changedEditor()});
$('quantity').addEventListener('change',()=>setValue('quantity',bounded(val('quantity'),1,999,1)));
$('preset').addEventListener('change',()=>{const p=PALETTES[val('preset')];if(!p)return;if(val('cardMode')!=='fate')setValue('bg',p[0]);setValue('gold',p[1]);setValue('ink',val('cardMode')==='fate'?'#000000':p[2]);if(editorKind==='project')setValue('projectFateInk','#000000');changedEditor()});
for(const id of ['overrideColors','overrideOrnaments'])$(id).addEventListener('change',()=>{commit();dirty();refreshEditorAppearance()});
$('insertAction').addEventListener('click',changedEditor);$('resetOrnament').addEventListener('click',changedEditor);
$('resetTypography').addEventListener('click',()=>{applyTypography(defaultTypography());changedEditor()});
$('upload').addEventListener('change',()=>uploadArtwork($('upload').files?.[0]));$('clearArt').addEventListener('click',()=>{const card=currentCard();if(!card)return;card.art=null;art=emptyArt;$('upload').value='';$('artStatus').textContent='Artwork removed.';dirty();draw()});
$('ornamentUpload').addEventListener('change',()=>uploadOrnament($('ornamentUpload').files?.[0]));
$('resetCard').addEventListener('click',()=>{if(editorKind!=='card'||!confirm('Reset this card’s details and artwork? Shared project settings will not change.'))return;const card=currentCard(),fresh=defaultCard(currentDeck);Object.assign(card,{...fresh,id:card.id,quantity:card.quantity,colors:card.colors,ornament:card.ornament});dirty();setEditorView('card',currentDeck,card)});
$('download').addEventListener('click',async()=>{if(!ready||!currentCard())return;commit();renderCard(currentDeck,currentCard());const bytes=await canvasPNG(renderCanvas);downloadBlob(new Blob([bytes],{type:'image/png'}),safeName(labelCard(currentCard()))+'.png')});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&changed)autoSave()});
window.addEventListener('pagehide',()=>{if(changed)autoSave()});
window.addEventListener('beforeunload',e=>{if(changed&&(recoveryPending||!recoveryAvailable)){e.preventDefault();e.returnValue=''}});
