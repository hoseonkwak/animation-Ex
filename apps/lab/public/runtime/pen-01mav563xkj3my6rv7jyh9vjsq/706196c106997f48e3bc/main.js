const palettes=[{sky:{DEFAULT:'#3577c7',mist:'#dceaff',ink:'#163560'}},{sky:{DEFAULT:'#e05638',mist:'#ffe3d1',ink:'#7b251f'}}]
const section=document.querySelector('section')
document.querySelectorAll('i').forEach((bar,i)=>bar.style.height=[62,45,89,68,93,78,39][i]+'%')
function apply(index) {
 for(const [group,colors] of Object.entries(palettes[index])){
   for(const [tone,value] of Object.entries(colors)){
     const key='--'+group+(tone==='DEFAULT'?'':'-'+tone)
     section.style.setProperty(key,value)
   }
 }
 section.dataset.palette=index
 section.querySelector('output').textContent='--sky: '+section.style.getPropertyValue('--sky')
}
apply(0)
document.querySelector('button').onclick=()=>apply(1-Number(section.dataset.palette))