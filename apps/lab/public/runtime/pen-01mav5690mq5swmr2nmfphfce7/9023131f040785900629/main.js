const card=document.querySelector('section')
document.querySelector('button').onclick=()=>{
 const narrow=card.clientWidth>260
 card.style.width=narrow?'220px':'100%'
 card.dataset.size=narrow?'compact':'wide'
}