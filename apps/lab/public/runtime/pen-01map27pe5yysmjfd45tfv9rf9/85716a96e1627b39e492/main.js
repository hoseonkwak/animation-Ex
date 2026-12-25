const panel=document.querySelector('aside'), button=document.querySelector('button')
panel.ontoggle=()=>{
 const open=panel.matches(':popover-open')
 button.textContent=open?'메모 닫기':'메모 열기'
 button.setAttribute('aria-expanded',String(open))
}
panel.showPopover()