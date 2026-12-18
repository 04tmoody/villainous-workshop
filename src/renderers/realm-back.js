// The back template's frame is on the left. The rest is intentionally texture only.
function realmBackQuoteLayout(ctx,source){
 let quote=String(source||'').trim();
 // Accept a pasted quote, with or without enclosing quotation marks.
 if((quote.startsWith('“')&&quote.endsWith('”'))||(quote.startsWith('"')&&quote.endsWith('"')))quote=quote.slice(1,-1).trim();
 if(!quote)return null;
 const maxW=1500,maxH=1000;
 for(let size=75;size>=1;size--){
  ctx.font=fontSpec(size,titleFont,false,true);
  const lines=[];
  for(const paragraph of quote.split(/\r?\n/)){
   if(!paragraph.trim()){lines.push('');continue}
   let line='';
   for(const word of paragraph.trim().split(/\s+/)){
    if(ctx.measureText(line?line+' '+word:word).width<=maxW){line=line?line+' '+word:word;continue}
    if(line){lines.push(line);line=''}
    if(ctx.measureText(word).width<=maxW){line=word;continue}
    // Long, unbroken text must still fit, instead of overflowing the frame.
    for(const ch of Array.from(word)){
     if(line&&ctx.measureText(line+ch).width>maxW){lines.push(line);line=''}
     line+=ch
    }
   }
   lines.push(line)
  }
  const lineH=size*1.39;
  if(lines.length*lineH<=maxH&&lines.every(line=>ctx.measureText(line).width<=maxW))
   return {size,lineH,lines,widths:lines.map(line=>ctx.measureText(line).width)};
 }
 return null;
}
function realmQuoteMarkColor(bg){
 const rgb=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16)),gray=rgb.reduce((sum,v)=>sum+v,0)/3;
 return '#'+rgb.map(v=>Math.round((v*.56+gray*.44)*.62+255*.38).toString(16).padStart(2,'0')).join('');
}
function renderRealmBack(target=realmCanvas){
 if(target.width!==REALM_W)target.width=REALM_W;if(target.height!==REALM_H)target.height=REALM_H;
 const ctx=target.getContext('2d'),colors=effectiveRealmColors();
 ctx.clearRect(0,0,REALM_W,REALM_H);if(!printRenderOptions?.transparent){ctx.fillStyle=colors.bg;ctx.fillRect(0,0,REALM_W,REALM_H);realmTexture(ctx,[0,0,REALM_W,REALM_H]);}
 realmDrawBackFrame(ctx,colors.gold);
 const layout=realmBackQuoteLayout(ctx,realmData().back?.quote);if(!layout)return target;
 const {size,lineH,lines,widths}=layout,cx=949,firstY=637.5-(lines.length-1)*lineH/2;
 ctx.save();ctx.font=fontSpec(size,titleFont,false,true);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=colors.ink;
 lines.forEach((line,i)=>ctx.fillText(line,cx,firstY+i*lineH));
 const gap=size*.33,mw=size*.68,mh=size*.51,markColor=realmQuoteMarkColor(colors.bg);
 const last=lines.length-1;
 if(layers.realmBackOpenQuote)ctx.drawImage(tintedLayer('realmBackOpenQuote',markColor),cx-widths[0]/2-gap-mw,firstY-size*.5,mw,mh);
 if(layers.realmBackCloseQuote)ctx.drawImage(tintedLayer('realmBackCloseQuote',markColor),cx+widths[last]/2+gap,firstY+last*lineH-size*.5,mw,mh);
 ctx.restore();return target;
}
function renderCurrentRealm(target=realmCanvas){return realmSide==='back'?renderRealmBack(target):renderRealm(target)}
