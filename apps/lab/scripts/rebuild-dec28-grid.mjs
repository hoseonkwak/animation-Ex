export const examples = [
  {
    slug: 'pen-01maxtmtb1ntrbfy9y6hqd14ev',
    canonicalUrl: 'https://codepen.io/editor/anon/pen/01a07dd4-4d23-7e7b-9f41-3e0aa126751f',
    title: '열 수가 바뀔 때 칸을 따라 이동하는 앵커 타일',
    section: 'gallery',
    reason:
      'CSS-Tricks What’s Important 19에서 Bramus가 소개한 그리드 셀과 이동하는 콘텐츠의 분리 기법을 독립 구성했습니다.',
    html:
      '<main><div>' +
      Array.from({ length: 6 }, (_, i) => '<i style="anchor-name:--slot' + i + '"></i>').join('') +
      Array.from(
        { length: 6 },
        (_, i) =>
          '<b style="position-anchor:--slot' +
          i +
          ';--h:' +
          (170 + i * 30) +
          '">0' +
          (i + 1) +
          '</b>',
      ).join('') +
      '</div><button aria-pressed="false">두 열로 정렬</button></main>',
    css: `
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14212c;color:white;font:16px system-ui}
main{text-align:center;width:min(86vw,480px)}
div{display:grid;position:relative;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:10px;height:min(55vh,288px)}
div.two{grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(3,1fr)}
i{border:1px dashed #638296;border-radius:16px}
b{position:absolute;top:anchor(top);left:anchor(left);width:anchor-size(width);height:anchor-size(height);display:grid;place-items:center;background:hsl(var(--h) 85% 76%);color:#17262c;border-radius:16px;font-size:26px;transition:all .36s ease}
button{margin-top:22px;padding:12px 22px;border:1px solid;border-radius:22px;background:none;color:inherit;cursor:pointer;font:inherit}`,
    js: `const grid=document.querySelector('div'),btn=document.querySelector('button'),slots=grid.querySelectorAll('i'),tiles=grid.querySelectorAll('b')
function place(){
 tiles.forEach((tile,i)=>{
 const s=slots[i]
 Object.assign(tile.style,{left:s.offsetLeft+'px',top:s.offsetTop+'px',width:s.offsetWidth+'px',height:s.offsetHeight+'px'})
 })
}
if(!CSS.supports('left','anchor(left)')||!CSS.supports('width','anchor-size(width)')){
 place()
 new ResizeObserver(place).observe(slots[0])
}
btn.onclick=()=>{
 const two=grid.classList.toggle('two')
 btn.textContent=two?'세 열로 정렬':'두 열로 정렬'
 btn.setAttribute('aria-pressed',String(two))
}`,
    expected: { selector: 'div.two b:last-child' },
  },
]
