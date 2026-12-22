const board=document.querySelector('div')
for(const [title,sky,hill,land] of [['Alps','#92c3e5','#647f87','#31525a'],['Dunes','#ffe199','#b45635','#de8c43'],['Isles','#ffafaa','#148288','#0a5964'],['Fjord','#b79bda','#524878','#383651']]){
 const photo=document.createElement('button'),angle=(Math.random()*4+3)*(Math.random()>.5?1:-1);photo.textContent=title;photo.setAttribute('aria-pressed','false')
 for(const [key,value] of Object.entries({sky,hill,land,x:angle+'px',r:angle+'deg',y:(Math.random()*12-6)+'px'}))photo.style.setProperty('--'+key,value)
 photo.onclick=()=>{const selected=photo.getAttribute('aria-pressed')==='true';for(const other of board.children)other.setAttribute('aria-pressed','false');photo.setAttribute('aria-pressed',String(!selected))}
 board.append(photo)
}