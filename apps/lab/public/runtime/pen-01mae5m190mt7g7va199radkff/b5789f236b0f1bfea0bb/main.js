const note=document.querySelector('aside'), ref=document.querySelector('a')
if('showPopover' in note){
 note.popover='auto'
 const toggle=document.createElement('button')
 toggle.textContent=ref.textContent;toggle.setAttribute('aria-label','각주 설명');toggle.setAttribute('aria-expanded','false')
 toggle.popoverTargetElement=note
 note.ontoggle=()=>toggle.setAttribute('aria-expanded',String(note.matches(':popover-open')))
 ref.replaceWith(toggle)
}