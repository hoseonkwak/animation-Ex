const button=document.querySelector('button')
button.onclick=()=>{
 const rtl=document.querySelector('div').dir!=='rtl'
 document.querySelectorAll('div').forEach(row=>row.dir=rtl?'rtl':'ltr')
 button.textContent=rtl?'왼쪽부터 읽기':'오른쪽부터 읽기'
}