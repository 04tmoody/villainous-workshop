const $=id=>document.getElementById(id), c=$('card');let g=c.getContext('2d'),art=new Image(),renderValues=null,renderFlags=null,renderOrnament=null;const val=id=>renderValues&&Object.hasOwn(renderValues,id)?renderValues[id]:$(id).value;const flag=id=>renderFlags&&Object.hasOwn(renderFlags,id)?renderFlags[id]:$(id).checked;const W=750,H=1050;
// Fixed defaults for the 750 × 1050 preview; text sizes reduce automatically.
const CARD_LAYOUT=Object.freeze({
  artworkHeight:495,
  titleSize:54,
  titleOffset:8,
  abilitySize:43,
  abilityOffset:18,
  abilityWidth:575,
  abilityMaxWidth:640,
  abilityWidthStep:10,
  abilityTopPadding:12,
  abilityBottomPadding:62,
  typeSize:44,
  strengthCenterX:142,
  strengthCenterY:0.51,
  strengthNudgeX:-1,
  strengthNudgeY:1
});
