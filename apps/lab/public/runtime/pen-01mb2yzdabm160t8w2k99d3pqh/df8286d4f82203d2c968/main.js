const panel=document.querySelector('main'), toggle=document.querySelector('button')
let turn=0
function generate(){
 panel.querySelector('svg').innerHTML=[0,1,2].map((index)=>{
 const x=60+index*120
 const n=(index+turn)%3
 const arm=45+Math.round(Math.random()*66)
 const shape=['-34,55 34,55 44,136 -44,136','0,45 45,78 28,133 -28,133 -45,78','-42,58 42,58 24,135 -24,135'][n]
 return '<g><g transform="translate('+x+' 0)"><path d="M-25 79L-51 '+arm+'M25 79L51 '+arm+'M-16 125v37h-13M16 125v37h13" stroke="#352439" stroke-width="7" fill="none"/><polygon points="'+shape+'" fill="'+['#f07150','#358c80','#dfab27'][n]+'"/><circle cx="0" cy="35" r="26" fill="#f7af7e"/><path d="M-9 31v5M9 31v5M-5 44q5 5 10 0" fill="none" stroke="#352439" stroke-width="4"/></g></g>'
 }).join('')
 turn++
}
generate()
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'다시 만들기':'새 조합 만들기'
 generate()
}