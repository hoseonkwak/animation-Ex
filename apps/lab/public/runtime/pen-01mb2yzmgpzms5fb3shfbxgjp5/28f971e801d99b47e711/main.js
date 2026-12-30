const stage=document.querySelector('main'),btn=stage.querySelector('button')
const pick=stage.querySelector('select'),sample=stage.querySelector('div')
pick.onchange=()=>{
 sample.style.backgroundColor=pick.value
 stage.querySelector('output').textContent=getComputedStyle(sample).backgroundColor
}
pick.value='coral';pick.onchange()
btn.onclick=()=>{pick.selectedIndex=(pick.selectedIndex+39)%pick.length;pick.onchange();stage.classList.add('sampled')}