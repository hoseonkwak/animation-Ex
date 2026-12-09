// Independently authored faceted dragon head; no OBJ source/model reused.
function createFacetedDragon(){
 const head=new THREE.Group(),eyes=new THREE.Group(),jaw=new THREE.Group(),teeth=new THREE.Group();
 const shell=new THREE.MeshPhongMaterial({color:0x334752,shininess:100,emissive:0x314b5b,emissiveIntensity:.6,flatShading:true,specular:0x8899aa}),red=new THREE.MeshToonMaterial({color:0xe82f29,emissive:0x60100b,emissiveIntensity:.5}),ivory=new THREE.MeshPhongMaterial({color:0xffd8a0,emissive:0x3d2f19,emissiveIntensity:.7,flatShading:true});
 const piece=(group,name,geometry,material,position,scale=[1,1,1])=>{const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);mesh.scale.set(...scale);group.add(mesh);return mesh;};
 piece(head,'faceted-skull',new THREE.IcosahedronGeometry(1.12,0),shell,[0,.12,-.15],[.92,.86,1.25]);
 piece(head,'long-muzzle',new THREE.CylinderGeometry(.48,.73,1.4,5),shell,[0,-.12,1.17],[1,1,.8]).rotation.x=Math.PI/2;
 for(const side of [-1,1]){
  const horn=piece(head,side<0?'horn-left':'horn-right',new THREE.ConeGeometry(.22,1.4,4),ivory,[side*.69,1.12,-.48]);horn.rotation.z=side*-.35;horn.rotation.x=-.25;
  const cheek=piece(head,'cheek-'+side,new THREE.TetrahedronGeometry(.5),shell,[side*.87,-.04,.35],[.8,.8,1.25]);cheek.rotation.y=side*.7;
  piece(eyes,'eye-'+side,new THREE.OctahedronGeometry(.2,0),red,[side*.69,.24,.72],[.8,.62,1]);
  piece(head,'nostril-'+side,new THREE.OctahedronGeometry(.12,0),red,[side*.28,.1,1.87],[1,.45,.5]);
 }
 const lower=piece(jaw,'red-lower-jaw',new THREE.BoxGeometry(.82,.22,1.5),red,[0,-.67,1.05]);lower.rotation.x=-.15;
 for(let j=0;j<4;j++)for(const side of [-1,1]){const t=piece(teeth,'tooth-'+j+'-'+side,new THREE.ConeGeometry(.085,.35,4),ivory,[side*.35,-.41,.5+j*.35]);t.rotation.z=Math.PI;}
 for(let i=0;i<4;i++)piece(head,'brow-ridge-'+i,new THREE.ConeGeometry(.2,.42,4),ivory,[0,.95-i*.06,-.75+i*.36]);
 for(const [name,group] of Object.entries({head,eyes,jaw,teeth})){group.name='independent-dragon-'+name;group.position.y=10;group.scale.setScalar(6);}
 return {head,eyes,jaw,teeth};
}
