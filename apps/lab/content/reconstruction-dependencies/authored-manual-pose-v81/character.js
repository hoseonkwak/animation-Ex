// Independently authored unbranded woodland badger, not original Totoro geometry.
let isRotating=false;
let totoroCanvas=new Zdog.Illustration({element:'.zdog-canvas',dragRotate:true});
let fullbody=new Zdog.Anchor({addTo:totoroCanvas});
const fur='#766044',dark='#483f35',cream='#e7d5ad';
new Zdog.Shape({addTo:fullbody,path:[{y:80},{y:220}],stroke:210,color:fur,scale:{x:1.06,z:.8}});
new Zdog.Ellipse({addTo:fullbody,diameter:145,width:150,height:190,stroke:20,fill:true,color:cream,translate:{y:165,z:90}});
let totoro=new Zdog.Anchor({addTo:totoroCanvas});
new Zdog.Shape({addTo:totoro,path:[{x:-35,y:-75},{x:35,y:-75}],stroke:150,color:dark,scale:{y:1.12,z:.9}});
for(const side of [-1,1]){
 new Zdog.Shape({addTo:totoro,path:[{x:side*67,y:-133},{x:side*72,y:-170}],stroke:38,color:fur});
 new Zdog.Shape({addTo:totoro,path:[{x:side*67,y:-137,z:20},{x:side*71,y:-160,z:20}],stroke:18,color:cream});
 new Zdog.Shape({addTo:totoro,path:[{x:side*53,y:-125,z:51},{x:side*20,y:-55,z:78}],stroke:28,color:cream});
 new Zdog.Shape({addTo:totoro,translate:{x:side*42,y:-92,z:82},stroke:17,color:'#172927'});
 new Zdog.Shape({addTo:totoro,translate:{x:side*42-2,y:-96,z:89},stroke:5,color:'#ffffff'});
 new Zdog.Shape({addTo:fullbody,path:[{x:side*66,y:301,z:0},{x:side*66,y:322,z:49}],stroke:70,color:dark});
 for(let toe=-1;toe<=1;toe++)new Zdog.Shape({addTo:fullbody,path:[{x:side*66+toe*14,y:327,z:68},{x:side*66+toe*14,y:327,z:82}],stroke:8,color:cream});
}
new Zdog.Shape({addTo:totoro,path:[{y:-45,z:85},{y:-31,z:120}],stroke:65,color:cream,scale:{x:1.1,y:.65}});
new Zdog.Shape({addTo:totoro,path:[{x:-13,y:-43,z:148},{x:13,y:-43,z:148},{y:-32,z:151}],closed:true,fill:true,stroke:7,color:'#172927'});
new Zdog.Shape({addTo:totoro,path:[{x:-22,y:-18,z:128},{y:-10,z:133},{x:22,y:-18,z:128}],stroke:4,color:dark});
let bellymarks=new Zdog.Anchor({addTo:fullbody,translate:{y:140,z:113}});
// Acorn pendant and little leaf are new woodland-specific details.
new Zdog.Shape({addTo:bellymarks,path:[{x:-40,y:-20},{y:5},{x:40,y:-20}],stroke:4,color:dark});
new Zdog.Ellipse({addTo:bellymarks,width:30,height:40,stroke:12,fill:true,color:'#bc854c',translate:{y:21}});
new Zdog.Shape({addTo:bellymarks,path:[{x:-18,y:8},{x:18,y:8}],stroke:12,color:dark});
new Zdog.Shape({addTo:bellymarks,path:[{y:-1},{x:8,y:-10}],stroke:5,color:dark});
let arm=new Zdog.Anchor({addTo:fullbody,translate:{x:-100},rotate:{z:.3}}),arm2=new Zdog.Anchor({addTo:fullbody,translate:{x:100},rotate:{z:-.3}});
for(const a of [arm,arm2]){
 new Zdog.Shape({addTo:a,path:[{y:35},{y:145}],stroke:62,color:fur});
 new Zdog.Shape({addTo:a,path:[{x:-15,y:150,z:12},{x:15,y:150,z:12}],stroke:38,color:dark});
 for(let t=-1;t<=1;t++)new Zdog.Shape({addTo:a,path:[{x:t*13,y:165,z:20},{x:t*13,y:177,z:20}],stroke:7,color:cream});
}
new Zdog.Shape({addTo:fullbody,path:[{x:100,y:235,z:-40},{x:155,y:260,z:-70},{x:175,y:240,z:-100}],stroke:46,color:fur});
