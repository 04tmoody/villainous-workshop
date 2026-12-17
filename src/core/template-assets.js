// These images are transformations of the user-supplied PSD raster layers.
// layerSources is injected from assets/layers.json by the build.
const layers={};let psdReady=false;const tintCache=new Map();
function loadLayers(){
  return Promise.all(Object.entries(layerSources).map(([key,url])=>new Promise((resolve,reject)=>{
    const image=new Image();image.onload=()=>{layers[key]=image;resolve()};image.onerror=reject;image.src=url;
  }))).then(()=>{psdReady=true;draw()}).catch(()=>{$('frameStatus').hidden=false;$('frameStatus').textContent='Supplied layers could not be loaded; using the fallback frame.';draw()});
}
function tintedLayer(key,color){
  const cacheKey=key+color;if(tintCache.has(cacheKey))return tintCache.get(cacheKey);
  const img=layers[key],temp=document.createElement('canvas');temp.width=img.naturalWidth;temp.height=img.naturalHeight;
  const t=temp.getContext('2d');t.drawImage(img,0,0);t.globalCompositeOperation='source-in';t.fillStyle=color;t.fillRect(0,0,temp.width,temp.height);
  if(tintCache.size>36)tintCache.clear();tintCache.set(cacheKey,temp);return temp;
}
function drawTinted(key,color,x,y,w,h){g.drawImage(tintedLayer(key,color),x,y,w,h)}
