export function responsiveKineticTemplateV1(original) {
  if (
    !original.includes('function A()') ||
    !original.includes('function SCORE()') ||
    !original.includes('reset(window[letter]);')
  )
    throw Error('KINETIC_SOURCE_ALPHABET_MISSING')
  const runtime = [
    'gsap.defaults({overwrite:"auto"});',
    'function random(min,max){return Number(min)+Math.random()*(Number(max)-Number(min));}',
    'function showCtrls(){const controls=document.querySelector(".controls");if(controls)controls.style.display=showControls?"flex":"none";}',
    'function showPanel(){const button=document.getElementById("panelIconSVG"),backdrop=document.querySelector(".panelBackdrop");button.style.display=showInfoPanel?"block":"none";button.setAttribute("role","button");button.setAttribute("aria-label","About this original kinetic type example");button.setAttribute("tabindex","0");const toggle=()=>{const open=document.body.classList.toggle("motion-kinetic-info-open");button.setAttribute("aria-expanded",String(open));};button.addEventListener("click",toggle);button.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});backdrop.addEventListener("click",()=>{document.body.classList.remove("motion-kinetic-info-open");button.setAttribute("aria-expanded","false");});}',
    'function revealInfoIcon(){window.setTimeout(()=>{const button=document.getElementById("panelIconSVG");button.style.opacity="1";button.style.pointerEvents="auto";},Math.max(0,Number(revealInfoButtonAfterSeconds)||0)*1000);}',
    'function setPanelColors(){document.getElementById("stop1").setAttribute("stop-color",upperPanelColor);document.getElementById("stop2").setAttribute("stop-color",lowerPanelColor);document.getElementById("panelRect").setAttribute("stroke",rectStroke);document.getElementById("panelIcon").setAttribute("fill",iconFill);document.getElementById("panelIcon").setAttribute("stroke",iconStroke);document.getElementById("panelIconLine2").setAttribute("transform","rotate(90 50 50)");}',
  ].join('\n')
  const css =
    'html,body{height:100%;min-height:100%;font-family:system-ui,sans-serif}#main{height:100vh}#panelIconSVG{position:fixed;left:16px;top:16px;width:36px;height:36px;opacity:0;pointer-events:none;cursor:pointer;z-index:200}#panelIconSVG:focus-visible{outline:2px solid #8cbfd9}.panelBackdrop{display:none;position:fixed;inset:0;background:#050d15c9;z-index:100}.panel{display:none;position:fixed;left:50%;top:60px;transform:translateX(-50%);width:min(760px,calc(100vw - 40px));max-height:calc(100vh - 90px);overflow:auto;box-sizing:border-box;padding:24px;border:1px solid #486d84;border-radius:12px;background:#10242f;color:#d5e5ed;z-index:110}.motion-kinetic-info-open .panel,.motion-kinetic-info-open .panelBackdrop{display:block}#panelBgSVG{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.panel .contentWrapper{position:relative}.panel h1{font-size:26px;margin-bottom:18px}.panel p{font-size:15px;line-height:1.6;margin:14px 0}.panel svg{max-width:100%}.panel #rockLogo{height:auto;width:100%}.panel a{color:#a6d7ef}.controls{display:none}#userInput .input{box-sizing:border-box}'
  return { runtime, css }
}
