function drawCardTitle(name,A,divider,usePSD){
  const maxW=630,defaultSize=Math.min(100,Math.max(12,+val('titleFontSize')||CARD_LAYOUT.titleSize)),lineSpacing=Math.min(1.5,Math.max(.7,+val('titleLineSpacing')||.95)),center=(usePSD?(A+38+divider)/2:A+103)+CARD_LAYOUT.titleOffset+(+val('titleVerticalOffset')||0);
  g.font=fontSpec(defaultSize,titleFont);
  const natural=g.measureText(name).width;
  let lines=[name],size=defaultSize,leading=0;
  if(natural>maxW){
    const words=name.trim().split(/\s+/);
    if(words.length>1){
      // Two balanced lines within the existing title band; the divider never moves.
      // Leave a little breathing room above and below wrapped titles so the
      // glyphs stay inside the calibrated title band.
      const available=Math.max(20,divider-8-(A+43)),maxSize=Math.min(defaultSize,Math.floor(available/(2.08*lineSpacing)));
      let best=null;
      for(let i=1;i<words.length;i++){
        const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
        const wa=g.measureText(a).width,wb=g.measureText(b).width;
        const candidate=Math.min(maxSize,Math.floor(defaultSize*maxW/Math.max(wa,wb)));
        const balance=Math.abs(wa-wb);
        if(!best||candidate>best.size||(candidate===best.size&&balance<best.balance))best={lines:[a,b],size:candidate,balance};
      }
      lines=best.lines;size=Math.max(1,best.size);leading=size*.95;
    }else size=Math.max(1,Math.floor(defaultSize*maxW/natural));
  }
  g.font=fontSpec(size,titleFont);
  while(size>1&&lines.some(l=>g.measureText(l).width>maxW)){size--;g.font=fontSpec(size,titleFont)}
  if(lines.length===2)leading=size*lineSpacing;
  g.fillStyle=val('ink');g.textAlign='center';g.textBaseline='middle';
  const centerY=lines.length===2?Math.min(divider-8-size*.5-leading/2,Math.max(A+43+size*.5+leading/2,center))+1:center;
  lines.forEach((l,i)=>g.fillText(l,W/2,centerY+(i-(lines.length-1)/2)*leading,maxW));
  return {lines,size};
}

// Ability commands are parsed as layout blocks, not a second independent editor.
const isAbilityDivider=line=>/^-{3,}$/.test(line.trim());
function parseActionAbility(source){
  const unknown=new Set(),temporary=new Set(),blocks=[],lines=source.replace(/\r\n?/g,'\n').split('\n');
  const ink=val('ink'),auto=flag('autoHighlight');
  function words(s,bold=false){
    if(!s.trim())return [];
    if(bold)return s.trim().split(/\s+/).map(text=>({runs:[{text,bold:true,color:ink}]}));
    return parseStyledRules(s,allTypes(),auto,ink).filter(t=>!t.newline);
  }
  function icon(name){
    const action=findAction(name);
    if(!action){unknown.add(name);return null}
    if(action.placeholder)temporary.add(action.name);
    return {action};
  }
  function tokens(line){
    const out=[];let last=0;
    for(const m of line.matchAll(/\[\[([^\]\n]+)\]\]/g)){
      out.push(...words(line.slice(last,m.index)));
      const name=m[1].trim(),tok=icon(name);
      if(tok)out.push(tok);else out.push(...words(m[0]));
      last=m.index+m[0].length;
    }
    out.push(...words(line.slice(last)));return out;
  }
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(isAbilityDivider(line)){
      // A leading separator has an empty primary ability section.
      while(blocks.at(-1)?.kind==='gap')blocks.pop();
      if(!blocks.length)blocks.push({kind:'normal',tokens:parseStyledRules('',allTypes(),auto,ink)});
      blocks.push({kind:'divider'});
      continue;
    }
    if(!line.trim()){
      if(blocks.length&&!['gap','divider'].includes(blocks.at(-1).kind))blocks.push({kind:'gap'});
      continue;
    }
    const activation=line.match(/^\s*\[\[\s*Activate\s+Ability\s*\]\]\s*(.*)$/i);
    if(!activation){blocks.push({kind:'normal',tokens:tokens(line)});continue}
    const symbol=icon('Activate'),trailing=activation[1].trim();
    const cost=trailing.match(/^:\s*Pay\s+(\d+)\s+Power\s*\.?\s*$/i);
    if(cost){
      blocks.push({kind:'cost',tokens:[symbol,...words(':',true),...words('Pay '+cost[1]+' Power',true)]});
      continue;
    }
    const paragraph=[];
    if(trailing)paragraph.push(tokens(trailing));
    while(i+1<lines.length&&lines[i+1].trim()&&!isAbilityDivider(lines[i+1])&&!/^\s*\[\[\s*Activate\s+Ability\s*\]\]/i.test(lines[i+1]))paragraph.push(tokens(lines[++i]));
    if(paragraph.length)blocks.push({kind:'side',symbol,paragraph});
    else blocks.push({kind:'normal',tokens:[symbol]});
  }
  while(blocks.at(-1)?.kind==='gap')blocks.pop();
  return {blocks,unknown:[...unknown],temporary:[...temporary]};
}

function layoutActionAbility(blocks,size,width,iconScale){
  const ratio=size/CARD_LAYOUT.abilitySize,lineH=size*(+val('abilityLineSpacing')||1.23);
  g.font=fontSpec(size,bodyFont);const space=g.measureText(' ').width;
  const gap=(a,b)=>a?.action||b?.action?Math.max(space,size*.38):space;
  function measure(token,iconH){
    if(token.action)return {...token,w:iconH*actionAspect(token.action),h:iconH};
    return {...token,w:measureRuns(token.runs,size),h:lineH};
  }
  function rowWidth(items){return items.reduce((sum,item,i)=>sum+item.w+(i?gap(items[i-1],item):0),0)}
  function rowsFor(tokens,maxW,kind='normal'){
    const count=tokens.filter(t=>t.action).length,plain=tokens.filter(t=>!t.action);
    const shortConnector=plain.every(t=>/^(?:or|and|:)$/i.test(t.runs.map(r=>r.text).join('')));
    let base=kind==='cost'?136:count===1&&!plain.length?164:count>1&&shortConnector?117:96;
    let ih=base*ratio*iconScale,items=tokens.map(t=>measure(t,ih));
    if(count&&rowWidth(items)>maxW){
      // Prefer preserving the typed mixed row, before wrapping around the icon.
      const iconW=items.filter(t=>t.action).reduce((s,t)=>s+t.w,0);
      const nonIconW=rowWidth(items)-iconW;
      if(nonIconW<maxW){ih=Math.max(ih*.6,ih*Math.min(1,(maxW-nonIconW)/iconW));items=tokens.map(t=>measure(t,ih))}
    }
    const rows=[];let current=[];
    function finish(){if(current.length){rows.push({items:current,w:rowWidth(current),h:Math.max(lineH,...current.map(t=>t.h))});current=[]}}
    for(const item of items){
      if(current.length&&rowWidth([...current,item])>maxW+.01)finish();
      current.push(item);
    }
    finish();return rows;
  }
  function stack(rows){return rows.reduce((s,r)=>s+r.h,0)+Math.max(0,rows.length-1)*size*.08*(+val('abilityLineSpacing')||1)}
  const result=[];
  for(const block of blocks){
    if(block.kind==='gap'){result.push({kind:'gap',h:size*.47,w:0});continue}
    if(block.kind==='divider'){result.push({kind:'divider',w:width,h:Math.max(8,size*.55)});continue}
    if(block.kind==='side'){
      const ih=116*ratio*iconScale,icon=measure(block.symbol,ih),sideGap=size*.44,colWidth=width-icon.w-sideGap;
      const rows=block.paragraph.flatMap(tokens=>rowsFor(tokens,Math.max(1,colWidth)));
      const columnW=Math.max(0,...rows.map(r=>r.w)),bodyH=stack(rows);
      result.push({kind:'side',icon,sideGap,rows,columnW,bodyH,w:icon.w+sideGap+columnW,h:Math.max(ih,bodyH)});
    }else{
      const rows=rowsFor(block.tokens,width,block.kind);
      for(const r of rows)result.push({...r,kind:'row'});
    }
  }
  const interGap=size*.13,total=result.reduce((sum,b,i)=>sum+b.h+(i&&b.kind!=='gap'&&result[i-1].kind!=='gap'?interGap:0),0);
  return {blocks:result,total,interGap,size,width,gap,fitWidth:result.every(b=>b.w<=width+.1)};
}
function drawActionAbility(source,top,bottom,preferredCenter){
  const parsed=parseActionAbility(source),maxHeight=bottom-top;
  let layout=null,fit=false;
  const preferredSize=Math.min(100,Math.max(12,+val('abilityFontSize')||CARD_LAYOUT.abilitySize));
  outer:for(let size=preferredSize;size>=1;size--){
    // Use full-size icons at the default width first, then widen if needed.
    for(const scale of [1,.88,.76,.64,.52]){
      for(let width=CARD_LAYOUT.abilityWidth;;width=Math.min(CARD_LAYOUT.abilityMaxWidth,width+CARD_LAYOUT.abilityWidthStep)){
        layout=layoutActionAbility(parsed.blocks,size,width,scale);
        fit=layout.fitWidth&&layout.total<=maxHeight;
        if(fit)break outer;
        if(width>=CARD_LAYOUT.abilityMaxWidth)break;
      }
    }
  }
  const {blocks,size,width,total,interGap,gap}=layout;
  let y=Math.max(top,Math.min(preferredCenter-total/2,bottom-total));
  function drawRow(row,x,y){
    const middle=y+row.h/2;
    row.items.forEach((item,i)=>{
      if(i)x+=gap(row.items[i-1],item);
      if(item.action)drawAction(item.action,x,middle-item.h/2,item.w,item.h);
      else renderRuns(item.runs,x,middle,size);
      x+=item.w;
    });
  }
  g.save();g.beginPath();g.rect((W-width)/2,top,width,maxHeight);g.clip();
  blocks.forEach((block,i)=>{
    if(i&&block.kind!=='gap'&&blocks[i-1].kind!=='gap')y+=interGap;
    if(block.kind==='side'){
      const x=(W-block.w)/2;
      drawAction(block.icon.action,x,y+(block.h-block.icon.h)/2,block.icon.w,block.icon.h);
      let ry=y+(block.h-block.bodyH)/2;
      for(const row of block.rows){drawRow(row,x+block.icon.w+block.sideGap,ry);ry+=row.h+size*.08}
    }else if(block.kind==='row')drawRow(block,(W-block.w)/2,y);
    else if(block.kind==='divider'){
      g.strokeStyle=val('gold');g.lineWidth=2;
      const mid=y+block.h/2;
      g.beginPath();g.moveTo((W-block.w)/2,mid);g.lineTo((W+block.w)/2,mid);g.stroke();
    }
    y+=block.h;
  });
  g.restore();
  const warnings=[];
  if(parsed.unknown.length)warnings.push('Unknown action: '+parsed.unknown.join(', '));
  if(parsed.temporary.length)warnings.push('Temporary icon: '+parsed.temporary.join(', '));
  if(size<31||!fit)warnings.push('Ability is dense; consider shortening it.');
  if(!renderValues){$('rulesFeedback').className=warnings.length?'warning':'';
  $('rulesFeedback').textContent=warnings.length?warnings.join(' · '):size+' px · '+width+' px wide · formatted ability';}
  return layout;
}

function draw(){
  const A=CARD_LAYOUT.artworkHeight,base=A+40,usePSD=psdReady,fate=val('cardMode')==='fate';
  const printTransparent=!!printRenderOptions?.transparent,showPrintArtwork=printRenderOptions?.artwork!==false;
  const background=fate?'#f0ede4':val('bg');
  const divider=usePSD?A+(1256-970)/(2044-970)*(H-A):A+149;
  g.clearRect(0,0,W,H);
  let artGradient=g.createLinearGradient(0,0,W,A);artGradient.addColorStop(0,'#202c35');artGradient.addColorStop(1,'#53615c');
  if(!printTransparent)g.fillStyle=artGradient,g.fillRect(0,0,W,A);
  if(!art.naturalWidth){g.save();g.strokeStyle='#c9cfb855';g.lineWidth=2;g.strokeRect(24,24,W-48,A-48);text('YOUR ARTWORK',W/2,A/2-12,30,'#eae6d7',titleFont);text('Upload an image to begin',W/2,A/2+29,23,'#d5d8cc');g.restore()}
  if(showPrintArtwork&&art.complete&&art.naturalWidth){
    g.save();g.beginPath();g.rect(0,0,W,A);g.clip();
    const scale=Math.max(W/art.naturalWidth,A/art.naturalHeight)*+val('zoom'),w=art.naturalWidth*scale,h=art.naturalHeight*scale;
    g.drawImage(art,(W-w)/2+(w-W)/2*+val('x')/100,(A-h)/2+(h-A)/2*+val('y')/100,w,h);g.restore();
  }
  if(!printTransparent)g.fillStyle=background,g.fillRect(0,A,W,H-A);
  if(!printTransparent&&usePSD&&fate){g.drawImage(layers.fateTexture,0,A,W,H-A);}
  else if(!printTransparent&&usePSD){
    g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=.9;g.drawImage(layers.villainTexture,0,A,W,H-A);g.restore();
  }else if(!printTransparent){
    const shade=g.createRadialGradient(375,760,50,375,760,490);shade.addColorStop(0,'#ffffff0b');shade.addColorStop(1,'#00000035');g.fillStyle=shade;g.fillRect(0,A,W,H-A);
  }
  // Calculate the label before drawing the border, so long or dual types never overlap it.
  const types=selectedTypes(),typeRuns=[];
  types.forEach((t,i)=>{if(i)typeRuns.push({text:' / ',bold:true,color:val('ink')});typeRuns.push({text:t.name,bold:true,color:t.color})});
  let typeSize=CARD_LAYOUT.typeSize;
  while(measureRuns(typeRuns,typeSize)>400&&typeSize>16)typeSize--;
  const typeWidth=Math.max(224,measureRuns(typeRuns,typeSize)+24),typeY=usePSD?H-33:1007;
  g.strokeStyle=val('gold');g.lineWidth=2;
  if(usePSD){
    const ornaments=getOrnamentSettings();
    if(ornaments)drawOrnamentedFrame(A,typeWidth,ornaments);
    else{
      // Preserve the exact original frame render when ornaments are disabled.
      g.save();g.beginPath();g.rect(0,A,W,H-A);
      g.rect((W-typeWidth)/2,H-57,typeWidth,57);g.clip('evenodd');
      drawTinted('frame',val('gold'),0,A,W,H-A);g.restore();
    }
  }else{
    path([[0,A],[W,A]]);
    for(const d of [22,31])path([[d,base+d-22],[W-d,base+d-22],[W-d,1018-d+22],[d,1018-d+22]],true);
    for(const [x,y,sx,sy] of [[31,base+9,1,1],[719,base+9,-1,1],[719,1009,-1,-1],[31,1009,1,-1]])path([[x,y],[x+sx*61,y+sy*38],[x+sx*37,y+sy*40],[x+sx*38,y+sy*61],[x,y]],true);
    path([[80,divider],[670,divider]]);
    for(const x of [66,684]){g.beginPath();g.arc(x,divider,13,0,Math.PI*2);g.stroke()}
  }
  drawCardTitle(val('name').toUpperCase(),A,divider,usePSD);
  const rulesTop=divider+CARD_LAYOUT.abilityTopPadding;
  const rulesBottom=H-CARD_LAYOUT.abilityBottomPadding;
  // Retain the previous optical center for short Abilities. Expanded text blocks may
  // move only enough to fit inside the larger box; Strength never affects layout.
  const preferredCenter=(divider+28+H-132)/2+CARD_LAYOUT.abilityOffset+(+val('abilityVerticalOffset')||0);
  const maxRulesHeight=rulesBottom-rulesTop;
  if(/\[\[[^\]\n]+\]\]/.test(val('rules'))||val('rules').split(/\r\n?|\n/).some(isAbilityDivider)){
    drawActionAbility(val('rules'),rulesTop,rulesBottom,preferredCenter);
  }else{
    const tokens=parseStyledRules(val('rules'),allTypes(),flag('autoHighlight'),val('ink'));
  function measureAbilityTokens(size){
    g.font=fontSpec(size,bodyFont,false,tokens[0]?.runs?.[0]?.italic===true);
    const space=g.measureText(' ').width;
    return {space,words:tokens.map(token=>token.newline?token:{runs:token.runs,w:measureRuns(token.runs,size)})};
  }
  function wrapAbility(measured,maxLineWidth){
    const lines=[{words:[],width:0}];
    for(const word of measured.words){
      if(word.newline){lines.push({words:[],width:0});continue}
      let line=lines[lines.length-1];
      if(line.words.length&&line.width+measured.space+word.w>maxLineWidth){line={words:[],width:0};lines.push(line)}
      line.width+=(line.words.length?measured.space:0)+word.w;line.words.push(word);
    }
    return lines;
  }
  // Prioritize a readable font and the narrower default. Try progressively wider
  // lines at the current size before reducing the font by one pixel.
  const preferredWidth=CARD_LAYOUT.abilityWidth;
  const widthLimit=CARD_LAYOUT.abilityMaxWidth;
  let size=Math.min(100,Math.max(12,+val('abilityFontSize')||CARD_LAYOUT.abilitySize)),lines=[],space=0,maxLineWidth=preferredWidth,fit=false;
  for(let candidateSize=size;candidateSize>=1;candidateSize--){
    const measured=measureAbilityTokens(candidateSize);
    for(let width=preferredWidth;;width=Math.min(widthLimit,width+CARD_LAYOUT.abilityWidthStep)){
      size=candidateSize;space=measured.space;maxLineWidth=width;lines=wrapAbility(measured,width);
      fit=lines.length*size*(+val('abilityLineSpacing')||1.23)<=maxRulesHeight&&lines.every(l=>l.width<=width);
      if(fit||width>=widthLimit)break;
    }
    if(fit)break;
  }
  const lineSpacing=Math.min(1.5,Math.max(.7,+val('abilityLineSpacing')||1.23));
  const halfHeight=lines.length*size*lineSpacing/2;
  const ruleCenter=halfHeight*2<=maxRulesHeight
    ?Math.max(rulesTop+halfHeight,Math.min(preferredCenter,rulesBottom-halfHeight))
    :(rulesTop+rulesBottom)/2;
  let yy=ruleCenter-(lines.length-1)*size*lineSpacing/2+(+val('abilityVerticalOffset')||0);
  // The expanded Ability area may overlap the Strength emblem, but not the type label.
  g.save();g.beginPath();g.rect((W-maxLineWidth)/2,rulesTop,maxLineWidth,maxRulesHeight);g.clip();
  for(const line of lines){let xx=(W-line.width)/2;for(const word of line.words){renderRuns(word.runs,xx,yy,size);xx+=word.w+space}yy+=size*lineSpacing}
  g.restore();
  const warning=size<31||lines.length>8||!fit;
  if(!renderValues){  $('rulesFeedback').className=warning?'warning':'';
  $('rulesFeedback').textContent=warning?'Ability is dense ('+lines.length+' lines, '+size+' px). Consider shortening it to meet the charter guidelines.':lines.length+' '+(lines.length===1?'line':'lines')+' · '+size+' px · '+maxLineWidth+' px wide';}
  }
  if(!usePSD&&!printTransparent){g.fillStyle=background;g.fillRect((W-typeWidth)/2,987,typeWidth,50)}
  renderRuns(typeRuns,(W-measureRuns(typeRuns,typeSize))/2,typeY,typeSize);
  if(val('cost')){
    if(usePSD){
      const w=W*320/1440,h=H*304/2044;
      if(printTransparent){g.save();g.globalCompositeOperation='destination-out';g.drawImage(layers.costFill,0,0,w,h);g.restore()}
      if(!printTransparent)drawTinted('costFill',background,0,0,w,h);drawTinted('costOutline',val('gold'),0,0,w,h);
      text(val('cost'),W*186/1440,H*194/2044+1,56,val('gold'),bodyFont,600);
    }else{g.strokeStyle=val('gold');path([[93,0],[93,48]]);emblem(93,94,54,val('cost'),false)}
  }
  if(val('strength')){
    if(usePSD){
      const w=W*290/1440,y=A+(1761-970)/(2044-970)*(H-A),h=H-y;
      if(printTransparent){g.save();g.globalCompositeOperation='destination-out';g.drawImage(fate?layers.strengthFate:layers.strengthFill,0,y,w,h);g.restore()}
      if(fate){if(!printTransparent)g.drawImage(layers.strengthFate,0,y,w,h)}else if(!printTransparent)drawTinted('strengthFill',background,0,y,w,h);drawTinted('strengthOutline',val('gold'),0,y,w,h);
      text(val('strength'),W*CARD_LAYOUT.strengthCenterX/1440+CARD_LAYOUT.strengthNudgeX,y+h*CARD_LAYOUT.strengthCenterY+CARD_LAYOUT.strengthNudgeY,55,val('gold'),bodyFont,600);
    }else emblem(72,977,59,val('strength'),true);
  }
}
