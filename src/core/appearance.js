function snapshot(){const assets={};for(const id of referencedAssets(project))if(Object.hasOwn(project.assets,id))assets[id]=project.assets[id];return copy({...project,assets})}
// Shared, deck, and card groups inherit independently. Fate's background stays fixed.
function effectiveColors(deck,card=null,ignoreCard=false){const base=project.settings.colors,d=project.decks[deck].colors;
 const shared={bg:base.bg,gold:base.gold,ink:deckMode(deck)==='fate'?base.fateInk:base.villainInk,preset:base.preset};
 return {...shared,...(d||{}),...(!ignoreCard&&card?.colors||{})}}
function effectiveOrnament(deck,card=null,ignoreCard=false){return (!ignoreCard&&card?.ornament)||project.decks[deck].ornament||project.settings.ornament}
function cardRenderState(deck,card){const co=effectiveColors(deck,card),orn=effectiveOrnament(deck,card),typography={...defaultTypography(),...(card.typography||{})};return {values:{...card,...typography,...co,...orn,cardMode:deckMode(deck),name:card.name},flags:{autoHighlight:card.autoHighlight,autoOrnamentTrim:orn.autoOrnamentTrim,separateInnerTrim:orn.separateInnerTrim},art:imageFor(card.art),ornament:maskFor(orn.asset)}}
