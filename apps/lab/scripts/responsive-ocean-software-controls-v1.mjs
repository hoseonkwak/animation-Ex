export function responsiveOceanSoftwareControlsV1(original) {
  const patches = []
  const add = (before, after) => {
    if (original.split(before).length - 1 !== 1)
      throw Error('OCEAN_SOURCE_EXPECTED_ONE ' + before.slice(0, 60))
    patches.push({ file: '/index.html', before, after, expectedCount: 1 })
  }
  const detector = original.match(/^let SOFT = .*$/m)?.[0]
  if (!detector || !detector.includes('swiftshader|llvmpipe|software'))
    throw Error('OCEAN_SOFTWARE_DETECTOR_MISSING')
  const setup = [
    '// D-080: explicit software-only reconstruction quality and scene-time inputs.',
    'let motionOceanControls=null,motionOceanQuality=null,motionOceanTime=null;',
    'if(SOFT){',
    ' Object.assign(Q,{gridX:48,gridY:72,waves:6,detail:3,cloudDiv:8,cloudSteps:8,fogDiv:5,beamSteps:3,rain:700,spray:600,climax:380,bloom:3,budget:64000,dpr:.5,msaa:0,noise3:16});',
    ' motionOceanControls=document.createElement("aside");motionOceanControls.id="motion-ocean-software-controls";motionOceanControls.dataset.motionPracticeControls="software-ocean";',
    ' motionOceanControls.innerHTML= \'<strong>Software renderer · reconstructed controls</strong><label>Render budget <select id="motion-ocean-quality"><option value="32000">32k pixels · low detail</option><option value="64000">64k pixels · low detail</option></select></label><label>Scene time <input id="motion-ocean-time" type="range" min="0" max="60" step="1" value="35"><output id="motion-ocean-output">35 seconds</output></label><small>The original software fallback is static. These added inputs render the original shader at a chosen scene time; continuous animation is not restored.</small>\';',
    ' Object.assign(motionOceanControls.style,{position:"fixed",top:"10px",left:"10px",zIndex:"30",maxWidth:"calc(100vw - 20px)",width:"330px",padding:"10px",boxSizing:"border-box",font:"12px/1.4 system-ui,sans-serif",background:"rgba(8,15,25,.92)",color:"#e5ecee",border:"1px solid #607080",borderRadius:"6px"});',
    ' document.body.appendChild(motionOceanControls);',
    ' for(const label of motionOceanControls.querySelectorAll("label"))Object.assign(label.style,{display:"flex",alignItems:"center",gap:"8px",marginTop:"6px"});',
    ' motionOceanQuality=document.getElementById("motion-ocean-quality");motionOceanTime=document.getElementById("motion-ocean-time");',
    '}',
  ].join('\n')
  add(detector, detector + '\n' + setup)
  const ratio = '  renderer.setPixelRatio(PR); renderer.setSize(VW, VH, true);'
  add(
    ratio,
    '  if(SOFT && motionOceanQuality) PR=Math.min(PR,Math.sqrt(Number(motionOceanQuality.value)/(VW*VH)));\n' +
      ratio,
  )
  const loop = original.match(/renderer\.setAnimationLoop\(\(\) => \{[\s\S]*?\n\}\);/)?.[0]
  if (!loop || !loop.includes('if (SOFT) dt = 0;'))
    throw Error('OCEAN_ORIGINAL_STATIC_LOOP_MISSING')
  const controls = [
    '} else {',
    ' renderer.setAnimationLoop(null);',
    ' const redraw=()=>{for(let k=0;k<4;k++){update(0);draw();}renderer.domElement.dataset.motionSceneTime=String(clock);};',
    ' motionOceanTime.addEventListener("input",()=>{clock=Number(motionOceanTime.value);document.getElementById("motion-ocean-output").textContent=clock+" seconds";redraw();});',
    ' motionOceanQuality.addEventListener("change",()=>{resize();redraw();});',
    ' redraw();',
    '}',
  ].join('\n')
  add(loop, 'if(!SOFT){\n' + loop + '\n' + controls)
  return {
    patches,
    notice:
      ' 원문은 software/SwiftShader/llvmpipe 감지 시 SOFT=true로 dt=0 정지 fallback을 사용합니다. 해당 경로에만 명시적 32k/64k render-budget·낮은 geometry/sample 품질과 장면 시간 range 입력을 새로 추가했습니다. 실제 사용자의 입력으로 원문 update(0)/draw 셰이더 프레임을 다시 그리며 하네스 시계 조작이나 원래 연속 애니메이션 복구로 집계하지 않습니다. 비소프트웨어 경로의 원문 연속 renderer loop는 그대로 보존했습니다.',
  }
}
