const feed=document.querySelector('article')
document.querySelector('button').onclick=e=>{
 const locked=document.documentElement.classList.toggle('lock')
 e.currentTarget.textContent=locked?'경계 풀기':'경계 고정하기'
 document.querySelector('output').textContent=locked?'경계 고정 · none':'기본 스크롤 · auto'
 feed.scrollTop=locked?feed.scrollHeight:0
}