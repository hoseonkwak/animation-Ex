// Newly authored supplemental vector samples, CC0-1.0.
// These paths are geometric letters and primitives, not recovered author images or GSAP branding.
export function responsivePixiParticleAssetV1(name) {
  const paths = {
    circle: '<circle cx="120" cy="120" r="90"/>',
    hexagon: '<path d="M120 18 208 69V171L120 222 32 171V69Z"/>',
    ringData: '<circle cx="120" cy="120" r="84" fill="none" stroke="white" stroke-width="22"/>',
    hexData:
      '<path d="M120 24 203 72V168L120 216 37 168V72Z" fill="none" stroke="white" stroke-width="20"/>',
    star: '<path d="m120 15 28 70 77 5-59 50 19 78-65-43-65 43 19-78-59-50 77-5Z"/>',
    'Group 139':
      '<path d="M195 55 170 78Q145 45 105 65T63 123Q63 181 125 183Q155 183 174 165V143H125V113H208V181Q176 218 121 218Q28 218 28 123T121 28Q165 28 195 55Z"/>',
    'Group 140':
      '<path d="M196 55 173 80Q123 39 77 76Q59 95 93 104L158 120Q212 136 207 174Q201 219 122 219Q63 218 27 188L51 162Q99 198 151 181Q174 174 171 159Q168 149 139 143L80 129Q24 115 29 78Q35 27 110 25Q159 23 196 55Z"/>',
    'Group 141':
      '<path fill-rule="evenodd" d="M103 23H137L220 218H180L162 174H77L59 218H20ZM91 140H148L120 70Z"/>',
    'Group 142':
      '<path fill-rule="evenodd" d="M39 25H125Q208 25 208 92Q208 158 125 158H78V218H39ZM78 61V123H124Q168 123 168 92Q168 61 124 61Z"/>',
    'Group 143':
      '<path d="M35 48Q72 23 122 23Q204 23 204 80Q204 105 175 121Q211 139 211 171Q211 220 124 220Q64 220 27 194L49 166Q85 189 126 187Q172 186 172 164Q172 141 122 141H94V107H122Q165 107 165 84Q165 57 121 57Q83 57 55 79Z"/>',
    'gsap-3-logo':
      '<rect x="10" y="36" width="220" height="168" rx="16" fill="#283e4e"/><path d="m64 71 54 49-54 49M122 169h55" fill="none" stroke="white" stroke-width="16"/>',
  }
  const shape = paths[name]
  if (!shape) throw Error('UNSUPPORTED_AUTHORED_PARTICLE_ROLE ' + name)
  const size = ['circle', 'hexagon', 'ringData', 'hexData', 'star'].includes(name) ? 32 : 240
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 240 240"><g fill="white">' +
    shape +
    '</g></svg>'
  )
}
