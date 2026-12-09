// Own unbranded aircraft geometry; original OBJ/model not used.
function createSampleAirplane(){
 const pieces=[];const add=(geometry,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const mesh=new THREE.Mesh(geometry);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.scale.set(sx,sy,sz);mesh.updateMatrix();const buffer=(geometry.index?geometry.toNonIndexed():geometry.clone()).applyMatrix4(mesh.matrix);pieces.push(buffer);};
 add(new THREE.CylinderGeometry(2,1.8,34,8),0,0,0,Math.PI/2);
 add(new THREE.ConeGeometry(2,10,8),0,0,22,Math.PI/2);
 add(new THREE.ConeGeometry(1.8,8,8),0,0,-21,-Math.PI/2);
 add(new THREE.SphereGeometry(3.4,8,6),0,1.7,10,0,0,0,.75,.4,2);
 const wing=new THREE.Shape();wing.moveTo(-28,-4);for(const p of [[-4,6],[4,6],[28,-4],[27,-8],[3,0],[-3,0],[-27,-8]])wing.lineTo(...p);wing.closePath();add(new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false}),0,.5,0,Math.PI/2);
 const tail=new THREE.Shape();tail.moveTo(-10,-20);for(const p of [[-2,-15],[2,-15],[10,-20],[9,-23],[-9,-23]])tail.lineTo(...p);tail.closePath();add(new THREE.ExtrudeGeometry(tail,{depth:.8,bevelEnabled:false}),0,.5,0,Math.PI/2);
 const fin=new THREE.Shape();fin.moveTo(14,0);for(const p of [[24,0],[22,12],[19,12]])fin.lineTo(...p);fin.closePath();add(new THREE.ExtrudeGeometry(fin,{depth:.9,bevelEnabled:false}),-.45,0,0,0,Math.PI/2);
 for(const x of [-10,10])add(new THREE.CylinderGeometry(2.4,2,7,8),x,-2,0,Math.PI/2);
 const positions=[],normals=[];for(const geometry of pieces){positions.push(...geometry.attributes.position.array);normals.push(...geometry.attributes.normal.array);geometry.dispose();}
 const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));merged.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));merged.computeBoundingBox();merged.computeBoundingSphere();
 const model=new THREE.Group(),mesh=new THREE.Mesh(merged,new THREE.MeshPhongMaterial({color:0x171511,specular:0xd0cbc7,shininess:5,flatShading:true}));mesh.name='independent-aircraft-fuselage-wings-engines-tail';model.add(mesh);return model;
}

// Own single-valued scissor mapping, same source top/bottom viewport anchors; fixes competing fromTo reverse state.
function updateBlueprintScissor(scene){const box=document.querySelector('.blueprint').getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(1,n)),enter=clamp((scene.h-box.top)/scene.h),leave=clamp((scene.h-box.bottom)/scene.h);scene.views[1].height=enter*(1-leave);scene.views[1].bottom=leave;}
