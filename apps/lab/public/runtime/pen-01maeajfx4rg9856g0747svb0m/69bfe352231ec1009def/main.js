const scroller=document.querySelector('section')
const btn=document.querySelector('button')
scroller.onscroll=()=>{scroller.dataset.end=String(scroller.scrollTop>scroller.clientHeight)}
btn.onclick=()=>scroller.scrollTop=scroller.scrollTop>0?0:scroller.scrollHeight