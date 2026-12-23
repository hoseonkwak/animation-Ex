const values=[-5,-7,-8,-8,-7,-6,-3,0,2,3,5,6,8,7,7,5,3,1,0,-2,-3,-4,-4,-5]
const cells=values.map(v=>{
 const el=document.createElement('strong')
 el.textContent=(v>0?'+':'')+v
 document.querySelector('section').append(el)
 return el
})
const reverse=document.querySelector('button')
function mapValues(direction){
 cells.forEach((el,i)=>{
   const value=values[i]*direction
   const end=value<0?'#70baff':'#ff7969'
   el.style.backgroundColor='color-mix(in srgb,'+end+' '+Math.abs(value)*12.5+'%,#fff4b5)'
 })
}
mapValues(1)
reverse.onclick=()=>{
 const flipped=reverse.getAttribute('aria-pressed')==='false'
 reverse.setAttribute('aria-pressed', String(flipped))
 mapValues(flipped?-1:1)
}