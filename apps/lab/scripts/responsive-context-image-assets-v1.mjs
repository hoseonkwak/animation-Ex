// Independently authored contextual replacement artwork, CC0-1.0.
export function responsiveContextImageV1(role) {
  if (role === 'grain')
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
      Array.from(
        { length: 100 },
        (_, i) =>
          '<circle cx="' +
          ((i * 29) % 80) +
          '" cy="' +
          ((i * 47) % 80) +
          '" r=".5" fill="#111" opacity=".18"/>',
      ).join('') +
      '</svg>'
    )
  if (role === 'moon')
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="611" height="611" viewBox="0 0 611 611"><rect width="611" height="611" fill="#08090d"/><circle cx="305.5" cy="305.5" r="278" fill="#c9cbd0"/><path d="M318 28a278 278 0 0 1 0 555Q512 490 510 310T318 28Z" fill="#92979f"/>' +
      [
        [181, 173, 40],
        [255, 430, 57],
        [410, 302, 45],
        [324, 215, 25],
        [181, 327, 18],
        [364, 469, 25],
        [462, 190, 17],
        [123, 264, 23],
      ]
        .map(
          ([x, y, r]) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="' +
            r +
            '" fill="#a4a9b1" stroke="#e1e2e5" stroke-width="4"/>',
        )
        .join('') +
      '</svg>'
    )
  if (role === 'typography-underlay')
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="970" height="250" viewBox="0 0 970 250"><rect width="970" height="250" fill="#292b3b"/>' +
      ['#6364d9', '#86bccd', '#e49a94', '#c8a6de', '#92b89a']
        .map(
          (color, i) =>
            '<path d="M0 ' +
            i * 50 +
            ' 970 ' +
            (i * 50 + 30) +
            'V' +
            (i * 50 + 50) +
            'L0 ' +
            (i * 50 + 20) +
            'Z" fill="' +
            color +
            '"/>',
        )
        .join('') +
      '</svg>'
    )
  throw Error('UNSUPPORTED_CONTEXT_IMAGE_ROLE ' + role)
}
