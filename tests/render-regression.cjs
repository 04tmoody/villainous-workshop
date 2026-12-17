// Integration regression: real canvas, a lightweight DOM/event adapter, and release HTML.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let canvasLib;try{canvasLib=require('@napi-rs/canvas')}catch{console.error('Render tests need the optional development dependency. Run npm install first.');process.exit(1)}
const {createCanvas,Image,loadImage,GlobalFonts}=canvasLib;
const root=path.resolve(__dirname,'..');
const {TextEncoder,TextDecoder}=require('util');
for(const f of fs.readdirSync(path.join(root,'assets','fonts')).filter(f=>f.endsWith('.ttf')))GlobalFonts.registerFromPath(path.join(root,'assets','fonts',f),'Card '+f.split('-')[0]);
const nodes=new Map();
function augment(o){Object.assign(o,{style:{},hidden:false,checked:false,value:'',children:[],dataset:{},classList:{add(){},remove(){},toggle(){}},listeners:{},addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)},setAttribute(){},removeAttribute(){},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},remove(){},querySelectorAll(){return[]},querySelector(){return augment({})},getBoundingClientRect(){return {left:0,top:0,width:750,height:1050}},focus(){},showModal(){this.open=true},close(){this.open=false},click(){for(const f of this.listeners.click||[])f({})},setPointerCapture(){}});return o}
function canvas(w=1,h=1){const c=augment(createCanvas(w,h));c.toBlob=cb=>cb(new Blob([c.toBuffer('image/png')],{type:'image/png'}));return c}
const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,['card','backCanvas'].includes(id)?canvas(750,1050):id==='realmCanvas'?canvas(4500,1275):augment({id}));return nodes.get(id)},createElement(tag){return tag==='canvas'?canvas():augment({})},querySelectorAll(){return[]},addEventListener(){},body:augment({}),activeElement:null};
const storage=new Map();const sandbox={document:doc,window:{addEventListener(){},scrollTo(){}},Image,console,TextEncoder,TextDecoder,crypto:require('crypto').webcrypto,Blob,URL,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:(fn,ms)=>ms===0?setTimeout(fn,0):0,clearTimeout(){},requestAnimationFrame:()=>1,confirm:()=>true,atob,btoa,Uint8Array,Uint8ClampedArray,ArrayBuffer,Map,Set,Buffer,loadImage,fs,assert,downloads:[]};
const release=fs.readFileSync(path.join(root,'dist','villain-workshop.html'),'utf8');
const js=release.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/initialize\(\);\s*$/,'');
const ctx=vm.createContext(sandbox);
vm.runInContext(js,ctx);
vm.runInContext(`(async()=>{
 for(const [k,src] of Object.entries(layerSources)){layers[k]=await loadImage(Buffer.from(src.split(',')[1],'base64'));}psdReady=true;ready=true;
 assert(project.backs.villain.layers.length===0);
 const crest=smallCanvas(200,200),ct=crest.getContext('2d');ct.strokeStyle='white';ct.lineWidth=4;ct.beginPath();ct.arc(100,100,80,0,Math.PI*2);ct.stroke();ct.beginPath();ct.moveTo(100,30);ct.lineTo(162,120);ct.lineTo(100,165);ct.lineTo(43,120);ct.closePath();ct.stroke();
 const id=putAsset(crest.toDataURL('image/png'),crest);
 const l={id:uid(),asset:id,name:'Crest',x:375,y:260,size:230,angle:0,flipX:false,flipY:false,symmetry:'none',strokeMode:'match',strokeAdjust:0,hidden:false,locked:false};
 const detail=smallCanvas(130,170),dt=detail.getContext('2d');dt.strokeStyle='white';dt.lineWidth=4;dt.beginPath();dt.moveTo(20,15);dt.bezierCurveTo(145,20,95,95,40,148);dt.bezierCurveTo(60,70,20,75,20,15);dt.stroke();
 const id2=putAsset(detail.toDataURL('image/png'),detail);
 const m={...l,id:uid(),asset:id2,name:'Flourish',x:180,y:440,size:240,symmetry:'lr',strokeMode:'original'};
 project.name='The Shadow King';project.settings.ornament.ornamentMode='angular';
 project.backs.villain.layers.push(l,m);
 openCardBack('villain');assert.equal(page,'back');assert.equal($('backView').hidden,false);
 renderCardBack('villain');assert.equal(backCanvas.width,750);assert.equal(backCanvas.height,1050);
 assert.equal(backLayerCopies(m).length,2);assert.deepEqual(backReflect(m,[-1,1]),{x:570,y:440,sx:-1,sy:1});
 const d=backLayerDimensions(l),stroke=backStrokeMask(l,d),a=stroke.canvas.getContext('2d').getImageData(0,0,stroke.canvas.width,stroke.canvas.height).data;
 l.strokeMode='original';l.strokeAdjust=0;const orig=backStrokeMask(l,d);
 l.strokeAdjust=3;const thicker=backStrokeMask(l,d);
 l.strokeAdjust=-2;const thinner=backStrokeMask(l,d);
 const mass=c=>{const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=3;k<data.length;k+=4)n+=data[k];return n};
 assert(mass(thicker.canvas)>mass(orig.canvas)&&mass(thinner.canvas)<mass(orig.canvas));l.strokeMode='match';l.strokeAdjust=0;
 backSwitchDeck('fate');assert.equal(backLayers().length,2);assert.equal(backColors('fate').bg,'#ffffff');
 renderCardBack('fate');assert.equal(backCanvas.width,750);assert.equal(backCanvas.height,1050);
 $('backIndependent').checked=true;$('backIndependent').listeners.change[0]();assert(project.backs.fate.independent);assert.equal(backLayers().length,2);assert.notEqual(backLayers()[0].id,l.id);
 backEdit(()=>backLayers()[0].x=150);assert.equal(project.backs.villain.layers[0].x,375);assert.equal(backLayers()[0].x,150);undoBack();assert.equal(backLayers()[0].x,375);undoBack(true);assert.equal(backLayers()[0].x,150);
 const legacy=snapshot();legacy.backs.villain.layers[0].symmetry='tb';legacy.backs.villain.layers[1].symmetry='both';const migrated=normalizeProject(legacy);assert.equal(migrated.backs.villain.layers[0].symmetry,'none');assert.equal(migrated.backs.villain.layers[1].symmetry,'lr');const old=snapshot();delete old.backs;assert.equal(normalizeProject(old).backs.villain.layers.length,0);
 const p=snapshot();assert(p.assets[id]&&p.assets[id2]);const decoded=await decodeProject(encodeProject(p));assert.equal(decoded.backs.fate.layers[0].x,150);assert.equal(decoded.backs.villain.layers[1].symmetry,'lr');assert(decoded.assets[id]);
 backSwitchDeck('villain');selectBackLayer(l.id);
 const evt=(x,y)=>({clientX:x,clientY:y,button:0,pointerId:1,preventDefault(){}});
 $('backSnap').checked=true;backPointerDown(evt(375,260));backPointerMove(evt(411,320));backPointerEnd(evt(411,320));assert.equal(backLayers()[0].x,411);assert.equal(backLayers()[0].y,320);
 const current=selectedBackLayer(),b=backHandles(current),corner=b.corners[2];const oldSize=current.size;
 backPointerDown(evt(corner.x,corner.y));backPointerMove(evt(current.x+(corner.x-current.x)*1.2,current.y+(corner.y-current.y)*1.2));backPointerEnd(evt(0,0));assert(selectedBackLayer().size>oldSize);
 downloadBlob=(blob,name)=>downloads.push({blob,name});await exportCardBack();assert(downloads[0].name.endsWith('villain-back.png'));assert.equal(new DataView(await downloads[0].blob.arrayBuffer()).getUint32(16),750);
 project.decks.villain.cards.push(defaultCard('villain'));await exportCards(['villain']);const files=await readZip(downloads[1].blob);assert(files.has('Villain Deck/Card_Back.png'));assert([...files.keys()].some(k=>k.includes('1x ')));
 // Test upload crop and fit using real decoded PNG data.
 const src=smallCanvas(360,540),sc=src.getContext('2d');sc.fillStyle='#ffffff';sc.fillRect(40,30,280,480);
 const im=await loadImage(src.toBuffer('image/png')),crop=cropBackMask(im);assert.equal(crop.width,280);assert.equal(crop.height,480);
 const solid=smallCanvas(30,30);solid.getContext('2d').fillRect(0,0,30,30);
 const solidImage=await loadImage(solid.toBuffer('image/png'));assert.throws(()=>cropBackMask(solidImage),/transparent background/);
 readImageFile=async()=>src.toDataURL('image/png');imageFromURL=async url=>loadImage(Buffer.from(url.split(',')[1],'base64'));
 await uploadBackImages([{name:'complete-design.png',size:3000}],true);assert.equal(backLayers().length,3);
 const fit=backLayers().at(-1),fitDims=backLayerDimensions(fit);assert(fitDims.w<=BACK_ART.w+.001&&fitDims.h<=BACK_ART.h+.001);
 assert(Math.abs(fitDims.w/fitDims.h-280/480)<.00001);
 project.name='An extremely long villain name intended to verify the footer will stay inside its available frame width without wrapping';
 const mm=backNameMetrics(backCanvas.getContext('2d'),project.name,400);assert(mm.w<=400);renderCardBack('villain');
 // Additional deck integration
 {
 navigate('home');assert.equal($('overviewDecks').children.length,2);
 const extra=makeCustomDeck('Fortune Deck','villain',12),other=makeCustomDeck('Challenge Deck','fate',18);
 assert.equal(deckIds().length,4);assert.equal(deckName(extra),'Fortune Deck');assert.equal(project.decks[extra].target,12);
 assert.throws(()=>makeCustomDeck('fortune deck'),/unique/);assert.equal(deckMode(other),'fate');
 assert.equal(defaultCard(other).cost,'');assert.equal(defaultCard(other).type,'Hero');assert.equal(defaultCard(extra).type,'Ally');
 assert.equal(effectiveColors(other).ink,project.settings.colors.fateInk);assert.equal(effectiveColors(extra).ink,project.settings.colors.villainInk);
 navigate('home');assert.equal($('overviewDecks').children.length,4);assert.equal($('navExtraDecks').hidden,false);
 navigate(extra);assert.equal($('deckTitle').textContent,'Fortune Deck');assert.equal($('deckView').hidden,false);
 const a=defaultCard(extra);a.name='Lucky Find';a.quantity=3;a.art=id;project.decks[extra].cards.push(a);
 const bcard=defaultCard(other);bcard.name='Trial';project.decks[other].cards.push(bcard);
 assert.equal(deckCount(extra),3);assert.equal(cardRenderState(other,bcard).values.cardMode,'fate');assert.equal(cardRenderState(extra,a).values.cardMode,'villain');
 renderCard(extra,a);renderCard(other,bcard);
 // Deck override affects only this deck.
 project.decks[extra].colors={bg:'#122233',gold:'#e0e0e0',ink:'#dddddd',preset:'blue'};
 assert.equal(effectiveColors(extra).bg,'#122233');assert.notEqual(effectiveColors('villain').bg,'#122233');
 openCardBack(extra);assert.equal(backComposition(extra),'villain');assert.equal(backColors(extra).bg,'#122233');
 $('backIndependent').checked=true;$('backIndependent').listeners.change[0]();assert.equal(backComposition(extra),extra);
 const eback=backLayers(extra);assert(eback.length>0);eback[0].x=222;assert.notEqual(project.backs.villain.layers[0].x,222);
 backSwitchDeck(other);assert.equal(backColors(other).bg,'#ffffff');assert.equal(backComposition(other),'villain');
 renderCardBack(other);
 // Save round-trip retains deck-specific cards, settings, backs and assets.
 const pack=await decodeProject(encodeProject(snapshot()));assert.deepEqual(deckIds(pack),deckIds());
 assert.equal(pack.decks[extra].name,'Fortune Deck');assert.equal(pack.decks[other].mode,'fate');assert.equal(pack.decks[extra].cards[0].quantity,3);assert.equal(pack.decks[extra].cards[0].art,id);
 assert.equal(pack.backs[extra].independent,true);assert.equal(pack.backs[extra].layers[0].x,222);assert.equal(pack.decks[extra].colors.bg,'#122233');assert(pack.assets[id]);
 const oldProject=snapshot();delete oldProject.decks[extra];delete oldProject.decks[other];delete oldProject.backs[extra];delete oldProject.backs[other];assert.equal(deckIds(normalizeProject(oldProject)).length,2);
 editCustomDeck(extra,'Fortune Revised','villain',20);assert.equal(deckName(extra),'Fortune Revised');assert.equal(project.decks[extra].cards[0].id,a.id);assert.equal(project.backs[extra].layers[0].x,222);
 navigate(extra);moveCard(extra,a.id);assert.equal($('moveDeckDialog').open,true);setValue('moveDeckDestination',other);$('moveDeckForm').listeners.submit[0]({preventDefault(){}});assert.equal(project.decks[extra].cards.length,0);assert(project.decks[other].cards.some(c=>c.id===a.id));assert.equal(deckCount(other),4);
 // Export all uses real deck names, each includes its own single back.
 await exportCards(deckIds());const multi=await readZip(downloads.at(-1).blob);
 for(const name of ['Villain Deck','Fate Deck','Fortune Revised','Challenge Deck'])assert(multi.has(name+'/Card_Back.png'));
 assert(multi.has('Challenge Deck/3x Lucky_Find.png'));assert(multi.has('Challenge Deck/1x Trial.png'));
 // Delete clears the deck and its back (including undo history), never default decks.
 assert.equal(deleteExtraDeck('villain'),false);assert(deleteExtraDeck(extra));assert.equal(project.decks[extra],undefined);assert.equal(project.backs[extra],undefined);assert.equal(backUndoStack.length,0);navigate('home');assert.equal($('overviewDecks').children.length,3);
 // Creation using the same dialog that users see.
 openDeckDetails();setValue('customDeckName','Relic Deck');setValue('customDeckTarget','8');setValue('customDeckMode','villain');$('deckDetailsForm').listeners.submit[0]({preventDefault(){}});
 assert.equal(deckName(page),'Relic Deck');assert.equal(project.decks[page].target,8);assert.equal($('deckDetailsDialog').open,false);
 const saved=await decodeProject(encodeProject(snapshot()));await installProject(saved);assert(deckIds().some(d=>deckName(d)==='Relic Deck'));assert.equal(project.decks[other].mode,'fate');assert.equal(project.decks[other].cards.length,2);assert.equal(page,'home');
 navigate(other);openCard(other,project.decks[other].cards[0].id);assert.equal(val('cardMode'),'fate');assert.equal(currentDeck,other);
 navigate('realm');assert.equal(page,'realm');assert.equal($('realmView').hidden,false);
 console.log('PASS: actual project installation/recovery navigation, custom Fate card editor, Realm remains accessible');
 console.log('PASS: multi-deck creation, UI navigation, styles, overrides, independent backs, save/load, move, rename, deletion, old projects, named export folders', [...multi.keys()]);
 }
 console.log('PASS: masks, stroke adjustment, symmetry, previews, independent composition, undo/redo, project roundtrip, drag/resize, full exports, transparent upload, fit and long title; stroke estimate',stroke.estimate,stroke.delta, [...files.keys()])
})()`,ctx).catch(e=>{console.error(e);process.exit(1)});
