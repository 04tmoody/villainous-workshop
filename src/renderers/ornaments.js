// Corner ornaments: every uploaded/preset mask describes the top-left corner.
// Its visible pixels are tinted to the card's chosen gold/border color.
const ORNAMENT_DEFAULTS=Object.freeze({size:96,inset:-1,orientation:'mirror',maxTrim:210});
const presetOrnaments=new Map();
let customOrnament=null,ornamentUploadVersion=0,ornamentTintCache=null,ornamentFrameBuffer=null;
function smallCanvas(width,height){
  const c=document.createElement('canvas');c.width=width;c.height=height;return c;
}
// Normalize away transparent margins; preserve partial alpha at the edges.
function cropOrnamentMask(source,requireTransparency=false){
  const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
  if(!sw||!sh)throw new Error('The ornament image has no usable size.');
  const scale=Math.min(1,1024/Math.max(sw,sh));
  const work=smallCanvas(Math.max(1,Math.round(sw*scale)),Math.max(1,Math.round(sh*scale)));
  const t=work.getContext('2d');t.drawImage(source,0,0,work.width,work.height);
  const pixels=t.getImageData(0,0,work.width,work.height).data;
  let minX=work.width,minY=work.height,maxX=-1,maxY=-1,hasTransparent=false;
  for(let y=0;y<work.height;y++)for(let x=0;x<work.width;x++){
    const a=pixels[(y*work.width+x)*4+3];
    if(a<255)hasTransparent=true;
    if(a>0){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
  }
  if(maxX<0)throw new Error('The ornament image is completely transparent.');
  if(requireTransparency&&!hasTransparent)throw new Error('Choose an ornament with a transparent background, rather than a solid rectangle.');
  const mask=smallCanvas(maxX-minX+1,maxY-minY+1);
  mask.getContext('2d').drawImage(work,minX,minY,mask.width,mask.height,0,0,mask.width,mask.height);
  return mask;
}
// Two original example designs, both drawn as transparent single-corner masks.
function presetOrnament(name){
  if(presetOrnaments.has(name))return presetOrnaments.get(name);
  if(name!=='angular'&&name!=='scroll')return null;
  const source=smallCanvas(128,128),t=source.getContext('2d');
  t.strokeStyle='#ffffff';t.lineWidth=2.8;t.lineJoin='round';t.lineCap='round';
  if(name==='angular'){
    const strokes=[
      [[125,2],[73,2],[57,17],[17,17],[17,57],[2,73],[2,125]],
      [[125,15],[79,15],[63,30],[30,30],[30,63],[15,79],[15,125]],
      [[30,30],[62,42],[42,62],[30,30]]
    ];
    for(const stroke of strokes){t.beginPath();stroke.forEach(([x,y],i)=>i?t.lineTo(x,y):t.moveTo(x,y));t.stroke()}
  }else{
    t.beginPath();t.moveTo(125,2);t.lineTo(70,2);t.quadraticCurveTo(20,2,2,70);t.lineTo(2,125);t.stroke();
    t.beginPath();t.moveTo(125,15);t.lineTo(80,15);t.bezierCurveTo(40,15,15,40,15,80);t.lineTo(15,125);t.stroke();
    t.beginPath();t.moveTo(44,16);t.quadraticCurveTo(67,31,45,46);t.quadraticCurveTo(31,67,16,44);t.stroke();
  }
  const mask=cropOrnamentMask(source);presetOrnaments.set(name,mask);return mask;
}
function activeOrnamentMask(){
  const choice=val('ornamentMode');
  return choice==='custom'?(renderValues?renderOrnament:customOrnament):presetOrnament(choice);
}
function ornamentGeometry(mask){
  const longest=+val('ornamentSize'),factor=longest/Math.max(mask.width,mask.height);
  return {w:mask.width*factor,h:mask.height*factor,inset:+val('ornamentInset')};
}
function clampTrim(n){return Math.min(ORNAMENT_DEFAULTS.maxTrim,Math.max(0,Math.round(n)))}
function updateOrnamentControls(){
  const mode=val('ornamentMode'),mask=activeOrnamentMask(),enabled=!!mask;
  $('ornamentOptions').hidden=!enabled;
  $('innerTrimControls').hidden=!$('separateInnerTrim').checked;
  if(mask&&$('autoOrnamentTrim').checked){
    const {w,h,inset}=ornamentGeometry(mask);
    $('ornamentCutH').value=String(clampTrim(w+inset-1));
    $('ornamentCutV').value=String(clampTrim(h+inset-1));
    $('ornamentInnerCutH').value=$('ornamentCutH').value;
    $('ornamentInnerCutV').value=$('ornamentCutV').value;
  }
  if(!$('separateInnerTrim').checked){
    $('ornamentInnerCutH').value=$('ornamentCutH').value;
    $('ornamentInnerCutV').value=$('ornamentCutV').value;
  }
  for(const id of ['ornamentSize','ornamentInset','ornamentCutH','ornamentCutV','ornamentInnerCutH','ornamentInnerCutV']){
    $(id+'Value').textContent=val(id)+' px';
  }
  if(mode==='custom'&&!customOrnament)ornamentStatus('Upload a transparent PNG or SVG to use your custom design.');
  else if(mode==='none')ornamentStatus('No ornaments; the base border remains unchanged.');
  else if(mode==='angular'||mode==='scroll')ornamentStatus('Original built-in design. The other corners are generated automatically.');
  else if(mode==='custom'&&customOrnament)ornamentStatus('Custom ornament loaded and automatically tinted to your border color.');
}
function ornamentStatus(message,error=false){
  $('ornamentStatus').textContent=message;$('ornamentStatus').className=error?'error':'';
}
function resetOrnamentAdjustments(){
  $('ornamentSize').value=String(ORNAMENT_DEFAULTS.size);
  $('ornamentInset').value=String(ORNAMENT_DEFAULTS.inset);
  $('ornamentOrientation').value=ORNAMENT_DEFAULTS.orientation;
  $('autoOrnamentTrim').checked=true;$('separateInnerTrim').checked=false;
  updateOrnamentControls();draw();
}
function getOrnamentSettings(){
  const mask=activeOrnamentMask();if(!mask)return null;
  const separate=flag('separateInnerTrim'),geom=ornamentGeometry(mask);
  const auto=flag('autoOrnamentTrim');
  const h=auto?clampTrim(geom.w+geom.inset-1):+val('ornamentCutH');
  const v=auto?clampTrim(geom.h+geom.inset-1):+val('ornamentCutV');
  return {...geom,mask,rotate:val('ornamentOrientation')==='rotate',
    hTrim:h,vTrim:v,innerH:separate&&!auto?+val('ornamentInnerCutH'):h,
    innerV:separate&&!auto?+val('ornamentInnerCutV'):v};
}
function tintedOrnament(mask,color){
  if(ornamentTintCache?.mask===mask&&ornamentTintCache.color===color)return ornamentTintCache.canvas;
  const canvas=smallCanvas(mask.width,mask.height),t=canvas.getContext('2d');
  t.drawImage(mask,0,0);t.globalCompositeOperation='source-in';t.fillStyle=color;t.fillRect(0,0,canvas.width,canvas.height);
  ornamentTintCache={mask,color,canvas};return canvas;
}
// Frame coordinates are derived from the actual supplied PSD ornament base
// at the existing 750 x 1050 export resolution.
function frameCorners(A,rotate,hasStrength){
  const corners=[
    {id:'tl',x:24.5,y:A+36.5,sx:1,sy:1,transpose:false},
    {id:'tr',x:W-24.5,y:A+36.5,sx:-1,sy:1,transpose:rotate},
    {id:'br',x:W-24.5,y:H-25.5,sx:-1,sy:-1,transpose:false},
    {id:'bl',x:24.5,y:H-25.5,sx:1,sy:-1,transpose:rotate}
  ];
  return corners.filter(c=>!(hasStrength&&c.id==='bl'));
}
function cornerTransform(t,corner){
  t.translate(corner.x,corner.y);t.scale(corner.sx,corner.sy);
}
function eraseCornerBorder(t,corner,settings){
  let h=settings.hTrim,v=settings.vTrim,ih=settings.innerH,iv=settings.innerV;
  if(corner.transpose){[h,v]=[v,h];[ih,iv]=[iv,ih]}
  t.save();cornerTransform(t,corner);
  // Clear just the line bands on the isolated transparent canvas.
  // Trim only the narrow bands occupied by the two frame lines. The horizontal
  // Ability divider and texture are never on this erase target.
  const band=3.8,inner=10.5;
  if(h>0)t.clearRect(-band,-band,h+band,2*band);
  if(v>0)t.clearRect(-band,-band,2*band,v+band);
  if(ih>0)t.clearRect(-band,inner-band,ih+band,2*band);
  if(iv>0)t.clearRect(inner-band,-band,2*band,iv+band);
  t.restore();
}
function drawOrnamentedFrame(A,typeWidth,settings){
  if(!ornamentFrameBuffer)ornamentFrameBuffer=smallCanvas(W,H);
  const t=ornamentFrameBuffer.getContext('2d');
  t.clearRect(0,0,W,H);
  // Work exclusively on the isolated transparent frame buffer, so erasing
  // frame pixels cannot punch holes into the generated card or its texture.
  t.save();t.beginPath();t.rect(0,A,W,H-A);t.rect((W-typeWidth)/2,H-57,typeWidth,57);t.clip('evenodd');
  t.drawImage(tintedLayer('frame',val('gold')),0,A,W,H-A);t.restore();
  const corners=frameCorners(A,settings.rotate,!!val('strength'));
  for(const corner of corners)eraseCornerBorder(t,corner,settings);
  g.drawImage(ornamentFrameBuffer,0,0);
  const mask=tintedOrnament(settings.mask,val('gold'));
  for(const corner of corners){
    g.save();cornerTransform(g,corner);
    // Relative to mirrored corner coordinates, transposition gives a true 90°
    // rotation on the top-right and bottom-left when requested.
    if(corner.transpose)g.transform(0,1,1,0,0,0);
    g.drawImage(mask,settings.inset,settings.inset,settings.w,settings.h);g.restore();
  }
}
function setupOrnamentEditor(){
  $('ornamentMode').addEventListener('change',()=>{
    $('autoOrnamentTrim').checked=true;updateOrnamentControls();draw();
  });
  for(const id of ['ornamentSize','ornamentInset','ornamentOrientation']){
    $(id).addEventListener('input',updateOrnamentControls);
    if(id==='ornamentOrientation')$(id).addEventListener('change',()=>{updateOrnamentControls();draw()});
  }
  for(const id of ['ornamentCutH','ornamentCutV','ornamentInnerCutH','ornamentInnerCutV']){
    $(id).addEventListener('input',()=>{$('autoOrnamentTrim').checked=false;updateOrnamentControls()});
  }
  for(const id of ['autoOrnamentTrim','separateInnerTrim']){
    $(id).addEventListener('change',()=>{updateOrnamentControls();draw()});
  }
  $('resetOrnament').addEventListener('click',resetOrnamentAdjustments);
  updateOrnamentControls();
}
setupOrnamentEditor();
