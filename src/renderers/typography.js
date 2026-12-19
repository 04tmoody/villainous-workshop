// Work with styled segments inside each word; punctuation stays attached to the word.
function escapeRegex(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function parseStyledRules(source,types,auto=true,ink='#fff'){
  // Blank or whitespace-only Abilities use the charter's italic fallback.
  // It is not a custom type mention and does not modify the entered text.
  if(!source.trim()){
    return ['No','additional','Ability.'].map(text=>({runs:[{text,bold:false,italic:true,color:ink}]}));
  }
  const plain=source,normal={bold:false,color:ink};
  const chars=plain.split(''),styles=Array(chars.length).fill(normal);
  if(auto){
    const byTerm=new Map();
    for(const t of types)for(const canonical of [t.name,t.plural])byTerm.set(canonical.toLowerCase(),{canonical,style:{bold:true,color:t.color}});
    const terms=[...byTerm.values()].map(t=>t.canonical).sort((a,b)=>b.length-a.length).map(escapeRegex);
    if(terms.length){
      const re=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+terms.join('|')+')(?![\\p{L}\\p{N}_])','giu');
      for(const m of plain.matchAll(re)){
        const spec=byTerm.get(m[0].toLowerCase());if(!spec)continue;
        const start=m.index,end=start+m[0].length;
        styles.fill(spec.style,start,end);
        if(spec.canonical.length===m[0].length)for(let i=0;i<m[0].length;i++)chars[start+i]=spec.canonical[i];
      }
    }
  }
  const tokens=[];
  for(const m of plain.matchAll(/\n|[^\s]+/gu)){
    if(m[0]==='\n'){tokens.push({newline:true});continue}
    const runs=[];let current=null;
    for(let i=m.index;i<m.index+m[0].length;i++){
      if(current!==styles[i]){current=styles[i];runs.push({...current,text:chars[i]})}
      else runs[runs.length-1].text+=chars[i];
    }
    tokens.push({runs});
  }
  return tokens;
}
// Embedded faces avoid OS-dependent substitutions and require no network.
const bodyFont='"Card Cabin", Cabin, Arial, sans-serif', titleFont='"Card Esteban", Esteban, Georgia, serif';
function fontSpec(size,font,weight=false,italic=false){
  const resolvedWeight=weight===true?700:weight===false?(font===bodyFont?500:400):weight;
  return (italic?'italic ':'')+resolvedWeight+' '+size+'px '+font;
}
function path(points,close=false){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();g.stroke()}
function text(t,x,y,size,color,font=bodyFont,bold=false,italic=false){g.font=fontSpec(size,font,bold,italic);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)}
function measureRuns(runs,size){let width=0;for(const r of runs){g.font=fontSpec(size,bodyFont,r.bold,r.italic);width+=g.measureText(r.text).width}return width}
function renderRuns(runs,x,y,size){for(const r of runs){g.font=fontSpec(size,bodyFont,r.bold,r.italic);const w=g.measureText(r.text).width;text(r.text,x+w/2,y,size,r.color,bodyFont,r.bold,r.italic);x+=w}return x}
function emblem(x,y,r,t,star){
  g.save();g.translate(x,y);g.fillStyle=val('cardMode')==='fate'?'#f0ede4':val('bg');g.strokeStyle=val('gold');g.lineWidth=3;
  for(let j=0;j<2;j++){g.beginPath();const n=star?16:40;for(let i=0;i<n;i++){let a=i*2*Math.PI/n-Math.PI/2,rr=(r-j*8)*(star&&i%2?.76:1);i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();if(!j){if(printRenderOptions?.transparent){g.save();g.globalCompositeOperation='destination-out';g.fill();g.restore()}else g.fill()}g.stroke()}
  text(t,0,2,r*.95,val('gold'),bodyFont,600);g.restore();
}
