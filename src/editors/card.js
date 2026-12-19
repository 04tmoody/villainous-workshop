function setValue(id,value){$(id).value=String(value??'')}
function applyTypography(typography){const t={...defaultTypography(),...(typography||{})};for(const k of Object.keys(t))setValue(k,t[k])}
function readTypography(){return Object.fromEntries(Object.keys(defaultTypography()).map(k=>[k,val(k)]))}
function applyOrnament(orn){for(const k of ORNAMENT_KEYS)setValue(k,orn[k]);for(const k of ORNAMENT_FLAGS)$(k).checked=!!orn[k];customOrnament=maskFor(orn.asset);$('ornamentUpload').value='';updateOrnamentControls()}
function readOrnament(){const out={};for(const k of ORNAMENT_KEYS)out[k]=val(k);for(const k of ORNAMENT_FLAGS)out[k]=$(k).checked;out.asset=customOrnament?(maskIds.get(customOrnament)||putAsset(customOrnament.toDataURL('image/png'),customOrnament)):null;return out}
function applyColors(co){for(const k of ['bg','gold','ink','preset'])setValue(k,co[k]);$('bgControl').hidden=val('cardMode')==='fate';$('paletteColors').className='palette-colors'+(val('cardMode')==='fate'?' fate':'')}
function readColors(){return Object.fromEntries(['bg','gold','ink','preset'].map(k=>[k,val(k)]))}
function setEditorView(kind,deck,card=null){
 editorEpoch++;editorKind=kind;currentDeck=deck;currentCardId=card?.id||null;
 $('editorView').hidden=false;$('editorTop').hidden=false;$('overviewView').hidden=true;$('deckView').hidden=true;$('realmView').hidden=true;$('backView').hidden=true;
 const isCard=kind==='card',isProject=kind==='project',sample=card||project.decks[deck].cards[0]||{...defaultCard(deck),name:'Card Name'};
 $('editorTitle').textContent=isCard?labelCard(card):isProject?'Villain settings':deckName(deck)+' overrides';
 $('editorSubtitle').textContent=isCard?deckName(deck)+' · '+(project.decks[deck].cards.indexOf(card)+1)+' of '+project.decks[deck].cards.length:isProject?'Shared by all decks':'Optional changes for this deck';
 $('cardNavigation').hidden=!isCard;$('cardFields').hidden=!isCard;$('artFields').hidden=!isCard;$('projectFields').hidden=!isProject;$('sharedTypes').hidden=!isProject;$('sharedActions').hidden=!isProject;$('resetCard').hidden=!isCard;$('download').hidden=!isCard;
 $('colorOverrideLabel').hidden=isProject;$('ornamentOverrideLabel').hidden=isProject;$('fateInkControl').hidden=!isProject;
 $('appearancePanel').open=isProject||kind==='deck';$('ornamentPanel').open=isProject||kind==='deck';
 $('overrideColors').checked=isProject||!!(isCard?card.colors:project.decks[deck].colors);
 $('overrideOrnaments').checked=isProject||!!(isCard?card.ornament:project.decks[deck].ornament);
 $('colorControls').hidden=!$('overrideColors').checked;$('ornamentControls').hidden=!$('overrideOrnaments').checked;
 setValue('cardMode',deckMode(deck));for(const k of CARD_KEYS)setValue(k,sample[k]);setValue('quantity',sample.quantity);$('autoHighlight').checked=sample.autoHighlight;applyTypography(sample.typography);updateDoubleTypeControls();
 $('upload').value='';$('artStatus').textContent=sample.art?'Artwork loaded.':'';art=imageFor(sample.art);
 if(isProject){const co=project.settings.colors;setValue('projectNameEdit',project.name);setValue('villainTargetEdit',project.decks.villain.target);setValue('fateTargetEdit',project.decks.fate.target);setValue('projectFateInk',co.fateInk);applyColors({bg:co.bg,gold:co.gold,ink:co.villainInk,preset:co.preset});applyOrnament(project.settings.ornament)}
 else{applyColors(effectiveColors(deck,card));applyOrnament(effectiveOrnament(deck,card))}
 if(isCard)updateCardJump();draw();
}
function updateCardJump(){const cards=project.decks[currentDeck].cards,select=$('cardJump');select.replaceChildren();for(const card of cards){const o=element('option',null,labelCard(card));o.value=card.id;select.append(o)}select.value=currentCardId||'';const i=cards.findIndex(c=>c.id===currentCardId);$('prevCard').disabled=i<=0;$('nextCard').disabled=i<0||i>=cards.length-1}
function refreshEditorAppearance(){const kind=editorKind,deck=currentDeck,card=kind==='card'?currentCard():null;if(!kind)return;
 $('colorControls').hidden=!$('overrideColors').checked;$('ornamentControls').hidden=!$('overrideOrnaments').checked;
 if(kind!=='project'){applyColors(effectiveColors(deck,card));applyOrnament(effectiveOrnament(deck,card))}
 draw()
}
function commit(){if(!editorKind||loading||renderValues)return;
 const deck=currentDeck,card=editorKind==='card'?currentCard():null;
 if(editorKind==='card'&&card){for(const k of CARD_KEYS)card[k]=val(k);card.quantity=bounded(val('quantity'),1,999,1);card.autoHighlight=$('autoHighlight').checked;card.typography=readTypography();card.colors=$('overrideColors').checked?readColors():null;card.ornament=$('overrideOrnaments').checked?readOrnament():null;
  $('editorTitle').textContent=labelCard(card);const opt=Array.from($('cardJump').options||$('cardJump').children).find(o=>o.value===card.id);if(opt)opt.textContent=labelCard(card);
 }else if(editorKind==='deck'){const d=project.decks[deck];d.colors=$('overrideColors').checked?readColors():null;d.ornament=$('overrideOrnaments').checked?readOrnament():null}
 else if(editorKind==='project'){project.name=val('projectNameEdit');project.decks.villain.target=bounded(val('villainTargetEdit'),1,999,30);project.decks.fate.target=bounded(val('fateTargetEdit'),1,999,15);project.settings.colors={bg:val('bg'),gold:val('gold'),villainInk:val('ink'),fateInk:val('projectFateInk'),preset:val('preset')};project.settings.ornament=readOrnament()}
}
