const svg=document.querySelector('svg')
const polygons=[
 [[1,7],[8,16],[17,15],[14,10],[9,7],[6,1],[1,7]],
 [[17,15],[23,16],[29,10],[20,7],[14,10],[17,15]],
 [[14,10],[20,7],[29,10],[25,3],[15,1],[9,7],[14,10]]
]
const geo={type:'FeatureCollection',features:polygons.map((ring,index)=>({
 type:'Feature',geometry:{type:'Polygon',coordinates:[ring]},properties:{name:['서쪽 습지','북쪽 고원','남쪽 해안'][index]}
}))}
for(const feature of geo.features){
 const shape=document.createElementNS(svg.namespaceURI,'path')
 const points=feature.geometry.coordinates[0].map(([x,y])=>[x*10+10,190-y*10].join(','))
 shape.setAttribute('d','M'+points.join('L')+'Z')
 svg.append(shape)
}
let selected=0
function show(){
 Array.from(svg.children).forEach((shape,i)=>shape.classList.toggle('active',selected===i))
 document.querySelector('output').textContent=geo.features[selected].properties.name
}
document.querySelector('button').onclick=()=>{selected=(selected+1)%geo.features.length;show()}
show()