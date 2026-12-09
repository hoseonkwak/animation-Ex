// Independently authored local asset loader and renderer lifecycle; not original source.
const localGridState={epoch:0,pending:0,loaded:0,aborted:0,disposed:0,resizes:0,frame:0,failures:[],lastPointer:null};
const localGridSamples=__SAMPLES__;
async function loadLocalGridTexture(index){
 const image=images[index],rect=rects[index],epoch=localGridState.epoch;
 const controller=new AbortController();rect.controller=controller;localGridState.pending++;
 let blobUrl;
 try{
  const response=await fetch(localGridSamples[index%localGridSamples.length],{signal:controller.signal});
  if(!response.ok)throw Error('Local sample status '+response.status);
  const blob=await response.blob();if(controller.signal.aborted)throw new DOMException('Aborted','AbortError');
  const sample=new Image();blobUrl=URL.createObjectURL(blob);
  await new Promise((resolve,reject)=>{sample.onload=resolve;sample.onerror=()=>reject(Error('Local SVG image load'));sample.src=blobUrl;});
  if(controller.signal.aborted||epoch!==localGridState.epoch)throw new DOMException('Aborted','AbortError');
  const w=rect.w*gridSize-imagePadding,h=rect.h*gridSize-imagePadding,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const scale=Math.max(w/sample.naturalWidth,h/sample.naturalHeight),sw=w/scale,sh=h/scale;
  canvas.getContext('2d').drawImage(sample,(sample.naturalWidth-sw)/2,(sample.naturalHeight-sh)/2,sw,sh,0,0,w,h);
  image.texture=PIXI.Texture.from(canvas);image.width=w;image.height=h;rect.loaded=true;rect.sample=index%localGridSamples.length;localGridState.loaded++;
 }catch(error){if(error.name==='AbortError')localGridState.aborted++;else{localGridState.failures.push(String(error));console.error(error);}}
 finally{if(blobUrl)URL.revokeObjectURL(blobUrl);localGridState.pending--;}
}
function rebuildLocalGrid(){
 clean();app.renderer.shader.reset();localGridState.epoch++;localGridState.resizes++;pointerDownTarget=0;
 for(const filter of app.stage.filters||[])filter.destroy();app.stage.filters=null;
 for(const child of app.stage.removeChildren()){
  for(const filter of child.filters||[])filter.destroy();
  if(child===container){for(const image of images){if(image.texture!==PIXI.Texture.EMPTY){image.texture.destroy(true);localGridState.disposed++;}}}
  child.destroy({children:true,texture:false,baseTexture:false});
 }
 initDimensions();initUniforms();initGrid();app.renderer.resize(width,height);
 app.stage.filters=[new PIXI.Filter(undefined,document.getElementById('stageFragment').textContent,uniforms)];
 initBackground();initContainer();initRectsAndImages();initEvents();app.stage.hitArea=app.renderer.screen;app.ticker.start();
}
