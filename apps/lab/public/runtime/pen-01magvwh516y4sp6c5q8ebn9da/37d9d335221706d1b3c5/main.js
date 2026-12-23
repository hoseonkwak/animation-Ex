const links=document.querySelectorAll('button')
links.forEach((link,index)=>link.onclick=()=>{
 links.forEach(other=>other.removeAttribute('aria-current'))
 link.setAttribute('aria-current','page')
 document.querySelector('output').textContent='0'+(index+1)+'　/　'+link.textContent
})