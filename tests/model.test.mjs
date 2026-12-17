import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { assembleScript } from '../scripts/assemble.mjs';

const source = (await assembleScript({ inlineAssets: false })).replace(/initialize\(\);\s*$/, '');
function setup() {
  const nodes = new Map();
  const stub = () => ({
    value: '', checked: false, hidden: false, style: {}, children: [], dataset: {},
    classList: { add() {}, remove() {}, toggle() {} }, getContext: () => ({}),
    addEventListener() {}, setAttribute() {}, removeAttribute() {}, focus() {},
    append(...v) { this.children.push(...v); }, replaceChildren(...v) { this.children = v; },
    querySelectorAll: () => []
  });
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, stub());
      return nodes.get(id);
    },
    createElement: stub, addEventListener() {}, querySelectorAll: () => [], body: stub()
  };
  const context = vm.createContext({
    document, window: { addEventListener() {}, scrollTo() {} }, Image: class {},
    localStorage: { getItem: () => null, setItem() {} },
    console, assert, crypto: crypto.webcrypto, TextEncoder, TextDecoder, Blob, URL,
    Uint8Array, Uint8ClampedArray, ArrayBuffer, DataView, Buffer, atob, btoa,
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0,
    confirm: () => true
  });
  vm.runInContext(source, context);
  return expression => vm.runInContext(expression, context);
}

test('default decks, additional decks, styles and inheritance', () => {
  const run = setup();
  run(`
    assert.equal(deckCount('villain'),0);
    assert.equal(project.decks.villain.target,30);
    assert.equal(project.decks.fate.target,15);
    const id=makeCustomDeck('Relics','fate',8);
    assert.equal(deckIds().length,3);
    assert.equal(defaultCard(id).type,'Hero');
    assert.equal(defaultCard(id).cost,'');
    assert.equal(effectiveColors(id).ink,'#000000');
    assert.equal(backComposition(id),'villain');
    project.decks[id].colors={bg:'#112233',gold:'#abcdef',ink:'#010101',preset:'blue'};
    assert.equal(effectiveColors(id).gold,'#abcdef');
    assert.notEqual(effectiveColors('villain').gold,'#abcdef');
    editCustomDeck(id,'Relics revised','villain',12);
    assert.equal(deckName(id),'Relics revised');
    assert.equal(defaultCard(id).type,'Ally');
    assert.equal(project.decks[id].target,12);
    assert.throws(()=>makeCustomDeck('relics revised'),/unique/);
    assert.equal(deleteExtraDeck('villain'),false);
    assert.equal(deleteExtraDeck(id),true);
    assert.equal(deckIds().length,2);
  `);
});

test('legacy project migration, realm limits, and left/right symmetry', () => {
  const run = setup();
  run(`
    const legacy=newProjectData();delete legacy.backs;delete legacy.realm;
    const migrated=normalizeProject(legacy);
    assert.equal(migrated.realm.locations.length,4);
    assert.equal(migrated.realm.back.quote,'');
    assert.equal(migrated.backs.villain.layers.length,0);
    const exaggerated=newProjectData();
    exaggerated.realm.locations=Array.from({length:12},(_,i)=>defaultRealmLocation(i));
    exaggerated.realm.back.quote='An original quote.';
    const n=normalizeProject(exaggerated);
    assert.equal(n.realm.locations.length,8);
    assert.equal(n.realm.back.quote,'An original quote.');
    assert.equal(backLayerCopies({symmetry:'none'}).length,1);
    assert.equal(backLayerCopies({symmetry:'lr'}).length,2);
    assert.equal(backLayerCopies({symmetry:'tb'}).length,1);
    assert.equal(backLayerCopies({symmetry:'both'}).length,1);
    const reflect=backReflect({x:180,y:310},[-1,1]);
    assert.equal(reflect.x,570);assert.equal(reflect.y,310);
    assert.equal(realmRowGeometry(3,0,900).diameter,225);
    assert(realmRowGeometry(6,0,900).diameter<225);
  `);
});

test('card type emphasis, blank ability and hyphen divider', () => {
  const run = setup();
  run(`
    const empty=parseStyledRules('',standardTypes);
    assert.equal(empty.map(t=>t.runs[0].text).join(' '),'No additional Ability.');
    assert(empty.every(t=>t.runs[0].italic));
    const runs=parseStyledRules('a hero and two allies',standardTypes).flatMap(t=>t.runs);
    assert(runs.some(r=>r.text==='Hero'&&r.bold&&r.color===typeByName('Hero').color));
    assert(runs.some(r=>r.text==='Allies'&&r.bold));
    assert(isAbilityDivider('---'));
    assert(!isAbilityDivider('--'));
  `);
});

test('deck gallery searches, filters, sorts and preserves deck order', () => {
  const run = setup();
  run(`
    const galleryCardA=defaultCard('villain');galleryCardA.name='Zeta';galleryCardA.rules='Move an Ally';galleryCardA.quantity=2;galleryCardA.art='asset-a';
    const galleryCardB=defaultCard('villain');galleryCardB.name='Alpha';galleryCardB.type='Hero';galleryCardB.rules='Draw a card';galleryCardB.quantity=1;
    const galleryCardC=defaultCard('villain');galleryCardC.name='Middle';galleryCardC.type='Item';galleryCardC.secondaryType='Effect';galleryCardC.quantity=4;
    project.assets['asset-a']='data:image/png;base64,iVBORw0KGgo=';
    project.decks.villain.cards=[galleryCardA,galleryCardB,galleryCardC];
    galleryState.query='ally';galleryState.filter='all';galleryState.sort='order';
    assert.deepEqual(galleryCards('villain').map(c=>c.name),['Zeta']);
    galleryState.query='';galleryState.filter='dual';galleryState.sort='name';
    assert.deepEqual(galleryCards('villain').map(c=>c.name),['Middle']);
    galleryState.filter='all';galleryState.sort='quantity-desc';
    assert.deepEqual(galleryCards('villain').map(c=>c.name),['Middle','Zeta','Alpha']);
    galleryState.sort='order';
    assert.deepEqual(galleryCards('villain').map(c=>c.name),['Zeta','Alpha','Middle']);
  `);
});

test('tokens and tiles normalize and round-trip front/back designs', async () => {
  const run = setup();
  await run(`(async()=>{
    const tile=defaultTile('circle');tile.name='Obstacle';tile.quantity=3;tile.backMode='independent';tile.front.symbol='★';tile.front.art='tile-art';tile.back.title='Obstacle back';
    project.assets['tile-art']='data:image/png;base64,iVBORw0KGgo=';project.tiles.push(tile);
    const packed=encodeProject(snapshot()),result=await decodeProject(packed);
    assert.equal(result.tiles[0].preset,'circle');assert.equal(result.tiles[0].templateId,'builtin-circle');assert.equal(result.tiles[0].quantity,3);assert.equal(result.tiles[0].backMode,'independent');assert.equal(result.tiles[0].front.symbol,'★');assert.equal(result.tiles[0].back.title,'Obstacle back');assert.equal(result.assets['tile-art'],'data:image/png;base64,iVBORw0KGgo=');
    const rectangle=defaultTile('rectangle');assert.equal(rectangle.backMode,'independent');assert.equal(tileTemplateSide(rectangle,'front').layout,'rectangle');assert.equal(tileTemplateSide(rectangle,'back').layout,'goal');
    project.tileTemplates.push({id:'template-decimal',name:'Decimal template',basePreset:'rectangle',separateBack:true,front:{layout:'custom',geometry:'rounded',colorMode:'villain',frame:'none',elements:[{id:'element-0',type:'border',x:.42,y:.08,w:.54,h:.76}]},back:{layout:'custom',geometry:'rounded',colorMode:'villain',frame:'none',elements:[]}});
    const templateResult=await decodeProject(encodeProject(snapshot())),savedTemplate=templateResult.tileTemplates[0];assert.equal(savedTemplate.front.elements[0].x,.42);assert.equal(savedTemplate.front.elements[0].w,.54);assert.equal(savedTemplate.front.elements[0].color,project.settings.colors.gold);
  })()`);
});

test('portable project ZIP round-trip preserves named decks, assets, quotes and back artwork', async () => {
  const run = setup();
  await run(`(async()=>{
    const id=makeCustomDeck('Bonus','villain',5);
    const art='data:image/png;base64,iVBORw0KGgo=';
    project.assets['test-asset']=art;
    const c=defaultCard(id);c.art='test-asset';c.quantity=3;c.name='Example';
    project.decks[id].cards.push(c);
    project.realm.back.quote='Every shadow has a story.';
    project.backs[id].independent=true;
    project.backs[id].layers.push({id:'layer1',name:'Example layer',asset:'test-asset',x:200,y:300,size:100,symmetry:'lr'});
    const packed=encodeProject(snapshot());const result=await decodeProject(packed);
    assert.equal(result.decks[id].name,'Bonus');
    assert.equal(result.decks[id].cards[0].quantity,3);
    assert.equal(result.realm.back.quote,'Every shadow has a story.');
    assert.equal(result.backs[id].layers[0].symmetry,'lr');
    assert.equal(result.assets['test-asset'],art);
    const check=await readZip(writeZip([['plain.txt',UTF8.encode('round trip')]]));
    assert.equal(DECODER.decode(check.get('plain.txt')),'round trip');
    const older=copy(result);older.backs[id].layers[0].symmetry='both';
    assert.equal(normalizeProject(older).backs[id].layers[0].symmetry,'lr');
  })()`);
});
