const base = `*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;text-align:center;font:16px system-ui,sans-serif}button{cursor:pointer;color:inherit;font:inherit;border:0;background:none;padding:0}button:focus-visible{outline:3px solid currentColor;outline-offset:5px}`

export const examples = [
  {
    slug: 'pen-01map27rbd87frzdcjd8jm49ag',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/NWjKxKP',
    title: '호버와 정밀 포인터를 함께 감지하는 조준판',
    section: 'button',
    reason:
      'CSS In Real Life의 두 번째 입력 감지 예시처럼 hover와 pointer의 조건이 모두 맞을 때만 마우스 접근에 반응한다. 터치에서도 조준점을 눌러 고정할 수 있다.',
    html: '<main><small>POINTER / 02</small><h1>조준점 맞추기</h1><button aria-pressed="false"><span><i></i></span><b>조준 고정</b></button><p></p></main>',
    css:
      base +
      `body{background:#101b20;color:#deffc1}h1{font-size:24px;letter-spacing:-1px}small,b{font:600 13px monospace;letter-spacing:.15em}span{position:relative;display:grid;place-items:center;width:min(65vw,48vh,290px);aspect-ratio:1;border-radius:50%;border:1px solid #608f86;background:repeating-radial-gradient(#061e24 0 12%,#32615e 12.2% 12.9%,#061e24 13% 23%)}span:before,span:after{content:"";position:absolute;width:95%;height:1px;background:#6ca797}span:after{rotate:90deg}i{z-index:1;width:16%;aspect-ratio:1;border:2px solid;border-radius:50%;background:radial-gradient(#c9ff7a 0 15%,transparent 17%);translate:-125% 110%;transition:translate .42s,scale .32s,background-color .3s}b{display:inline-block;padding:10px 22px;border:1px solid;border-radius:24px;margin-top:20px}p{font-size:14px;color:#abcbc4}p:before{content:"눌러서 중앙으로 이동"}@media(hover:hover) and (pointer:fine){button:hover i{translate:0 0;scale:1.4}p:before{content:"마우스를 올려 조준하세요"}}button[aria-pressed=true] i{translate:0 0;scale:1;background-color:#77bf5a;box-shadow:0 0 30px #bbff74}button[aria-pressed=true] b{background:#deffc1;color:#101b20}`,
    js: `const control=document.querySelector('button')
control.onclick=()=>{
 const lock=control.getAttribute('aria-pressed')!=='true'
 control.setAttribute('aria-pressed',String(lock))
 control.querySelector('b').textContent=lock?'고정 해제':'조준 고정'
}`,
    expected: { selector: 'button[aria-pressed=true] i' },
  },
  {
    slug: 'pen-01map27s0wg8nq9yz3bghn428v',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/VwPvPMp',
    title: '밑줄 색의 투명도로 부드럽게 드러나는 단어',
    section: 'text',
    reason:
      'CSS In Real Life 밑줄 효과 글의 첫 예시인 text-decoration-color의 투명도 전환을 활용한다. 마우스 접근과 클릭으로 한 단어씩 밑줄을 강조한다.',
    html: '<main><small>INDEX  /  03</small><h1><button>Coral</button><button>Ocean</button><button>Forest</button></h1><p>단어를 눌러 밑줄을 고정하세요</p></main>',
    css:
      base +
      `body{background:#fbf1e7;color:#39271e}main{width:min(90vw,840px)}small{font:600 12px monospace;letter-spacing:.24em}h1{display:flex;flex-wrap:wrap;justify-content:center;gap:.4em;font:italic clamp(44px,8vw,96px)/1.6 Georgia,serif}button{--accent:#dd5637;text-decoration:underline .105em transparent;text-underline-offset:.12em;transition:text-decoration-color .55s ease}button:nth-child(2){--accent:#1480c4}button:last-child{--accent:#29895b}button:is(:hover,:focus-visible,[aria-pressed=true]){text-decoration-color:var(--accent)}p{font-size:14px;min-height:24px;letter-spacing:.04em}`,
    js: `const words=document.querySelectorAll('button')
words.forEach(word=>word.onclick=()=>{
 const active=word.getAttribute('aria-pressed')!=='true'
 words.forEach(w=>w.setAttribute('aria-pressed',String(active&&w===word)))
 document.querySelector('p').textContent=active?'밑줄 고정 · '+word.textContent:'단어를 눌러 밑줄을 고정하세요'
})`,
    expected: { selector: 'h1 button:first-child[aria-pressed=true]' },
  },
  {
    slug: 'pen-01map27t77bmp4h9fsjr77dgfq',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/jObooew',
    title: '이미지 아래에서 올라와 설명을 펼치는 캡션',
    section: 'image',
    reason:
      'CSS In Real Life의 첫 슬라이드 캡션 예시처럼 이미지 영역 안에서 제목만 보이는 설명판을 위로 밀어 올린다. 터치에서는 버튼으로 열고 닫는다.',
    html: '<main><figure><figcaption><b>푸른 만의 저녁</b><p>밀물이 지나간 자리로 저녁빛이 번집니다. 멀리 보이는 섬 너머에서 첫 별이 뜹니다.</p></figcaption></figure><button aria-expanded="false">설명 펼치기 ＋</button></main>',
    css:
      base +
      `body{background:#eee8da;color:#203036}figure{position:relative;overflow:hidden;margin:0;width:min(84vw,74vh,510px);aspect-ratio:1.22;border-radius:20px;background:radial-gradient(circle at 68% 35%,#fff2b8 0 10%,transparent 10.3%),linear-gradient(#f2876a,#f7cba0 53%,#62b6ac 53%,#174858)}figure:before,figure:after{content:"";position:absolute;inset:0;background:#285965;clip-path:polygon(0 27%,16% 33%,23% 43%,36% 48%,44% 59%,0 63%)}figure:after{background:#183b4c;clip-path:polygon(100% 41%,87% 48%,83% 59%,69% 65%,65% 70%,100% 74%)}figcaption{position:absolute;z-index:1;bottom:0;left:0;width:100%;background:#0b273de8;color:white;text-align:left;padding:0 22px 18px;transform:translateY(calc(100% - 58px));transition:transform .45s cubic-bezier(.25,.7,.25,1)}b{display:block;line-height:58px;font-size:20px}p{margin:0;line-height:1.6;font-size:15px;color:#c6e2df}figure:hover figcaption,main.open figcaption{transform:none}button{margin-top:18px;padding:10px 24px;border:1px solid;border-radius:30px;font-size:14px}`,
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const open=document.querySelector('main').classList.toggle('open')
 button.setAttribute('aria-expanded',String(open))
 button.textContent=open?'설명 접기 －':'설명 펼치기 ＋'
}`,
    expected: { selector: 'main.open figcaption' },
  },
]
