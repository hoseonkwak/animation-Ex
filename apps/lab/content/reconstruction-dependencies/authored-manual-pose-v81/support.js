// Own manual pose controller; no webcam, TensorFlow, p5 or PoseNet runtime.
const manualPoseState={events:0,frames:0,last:null};
let manualHumanoid;
function applyManualPoseFrame(){
 totoro.rotate.y=headObject.rotationY;totoro.rotate.x=headObject.rotationX;
 totoro.translate.x=headObject.x;totoro.translate.y=headObject.y;
 fullbody.translate.x=bodyObject.x;fullbody.translate.y=bodyObject.y;fullbody.rotate.z=bodyObject.rotationZ;
 bellymarks.rotate.x=headObject.rotationX;bellymarks.rotate.z=bodyObject.rotationZ*-.75;
 arm.rotate.z=armObject.rotationZ;arm2.rotate.z=-armObject.rotationZ;arm.translate.y=bodyObject.y*-.5;arm2.translate.y=bodyObject.y*-.5;
 manualPoseState.frames++;
}
function updateManualPose(){
 const x=+document.getElementById('pose-x').value,y=+document.getElementById('pose-y').value,tilt=+document.getElementById('pose-tilt').value,lift=+document.getElementById('pose-lift').value;
 const points={nose:{x,y},leftEar:{x:400,y:200+lift},rightEar:{x:240,y:200+lift},leftEye:{x:350,y:190+tilt},rightEye:{x:290,y:190-tilt}};
 manualHumanoid.setPose({pose:{keypoints:Object.entries(points).map(([part,position])=>({part,position}))}});
 manualHumanoid.drawPoseTrail();manualPoseState.events++;manualPoseState.last={points,values:{x,y,tilt,lift}};
 document.getElementById('pose-readout').textContent=`코 (${x}, ${y}) · 기울기 ${tilt} · 귀 높이 ${lift}`;
}
function startManualPose(){manualHumanoid=new Humanoid();for(const range of document.querySelectorAll('.pose-controls input'))range.addEventListener('input',updateManualPose);document.getElementById('pose-reset').addEventListener('click',()=>{for(const e of document.querySelectorAll('.pose-controls input'))e.value=e.defaultValue;totoroCanvas.rotate.x=0;totoroCanvas.rotate.y=0;updateManualPose();});updateManualPose();globalThis.__readManualPose=()=>({totoroCanvas,totoro,fullbody,bellymarks,arm,arm2,headObject,bodyObject,armObject,humanoid:manualHumanoid,state:manualPoseState});}
