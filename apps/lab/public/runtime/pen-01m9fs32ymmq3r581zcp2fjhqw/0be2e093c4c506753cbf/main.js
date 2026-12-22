const panel = document.querySelector('main')
const control = panel.querySelector('button')
const rail = panel.querySelector('.rail')
control.onclick = () => {
 const expand = rail.children.length === 3
 if (expand) rail.insertAdjacentHTML('beforeend', "<article style=\"--h:130\"><div class=\"art\"></div><div><small>VOL. 04</small><h2>숲의 단면</h2></div></article><article style=\"--h:294\"><div class=\"art\"></div><div><small>VOL. 05</small><h2>호수의 저녁</h2></div></article><article style=\"--h:200\"><div class=\"art\"></div><div><small>VOL. 06</small><h2>푸른 언덕</h2></div></article>")
 else while (rail.children.length > 3) rail.lastElementChild.remove()
 control.textContent = expand ? '3장만 보기' : '카드 3장 추가'
 rail.scrollTo({left:expand ? rail.scrollWidth : 0,behavior:'smooth'})
}