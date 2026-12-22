const gallery=document.querySelector('section')
for(const [sky,far,near,x] of [['#fcc388','#be6953','#612f49',118],['#b8e4df','#459693','#183f54',168],['#d9c1f9','#946eab','#46396a',140]]){
 const image=new Image()
 image.alt='산 너머 해'
 image.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="'+sky+'"/><circle cx="'+x+'" cy="66" r="33" fill="#fff4c6"/><path d="M0 144L108 77L170 120L300 44V200H0Z" fill="'+far+'"/><path d="M0 106Q120 174 300 118V200H0Z" fill="'+near+'"/></svg>')
 gallery.append(image)
}
document.querySelector('button').onclick=e=>{e.currentTarget.textContent=gallery.classList.toggle('portrait')?'비율 바꾸기　3:4':'비율 바꾸기　4:3'}