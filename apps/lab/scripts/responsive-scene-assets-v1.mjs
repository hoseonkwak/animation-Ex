// Newly authored CC0 vector parts, aligned with each source scene's existing CSS layers.
const svg = (width, height, drawing) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${drawing}</svg>`
export function authoredResponsiveSceneAssetsV1(slug) {
  if (slug === 'bulk-01m36kees1hfsyx95e6gr2wmrn') {
    const root = 'https://s3-ap-southeast-2.amazonaws.com/mephystoprojects/sam/'
    return [
      [
        'bg.jpg',
        'poster-background',
        svg(
          439,
          591,
          '<rect width="439" height="591" fill="#f8e8bc"/><path d="M220 180 0 0H140Z M220 180 439 0H300Z M220 180 439 430V280Z M220 180 0 430V280Z" fill="#ead6a0"/><rect x="8" y="8" width="423" height="575" rx="3" fill="none" stroke="#345875" stroke-width="8"/>',
        ),
      ],
      [
        'body.png',
        'robot-poster-torso',
        svg(
          294,
          257,
          '<path d="M0 257V105Q8 40 90 25L147 65 205 25Q287 40 294 105V257Z" fill="#345875"/><path d="m95 24 52 40 52-40-30 233h-44Z" fill="#eef1e8"/><path d="m147 75 20 25-20 110-20-110Z" fill="#bd5f55"/><circle cx="245" cy="110" r="13" fill="#e8c56d"/><path d="m245 99 3 8 9 1-7 6 2 9-7-5-7 5 2-9-7-6 9-1Z" fill="#345875"/>',
        ),
      ],
      [
        'arm.png',
        'robot-poster-arm',
        svg(
          103,
          137,
          '<path d="M9 126Q-10 72 22 35L59 2 98 35 68 66Q61 102 49 137Z" fill="#456c85"/><path d="m43 31 22-24 29 29-22 24Z" fill="#e8ecdc"/><path d="M18 116 42 128" stroke="#223e57" stroke-width="10"/>',
        ),
      ],
      [
        'hand.png',
        'robot-poster-pointing-hand',
        svg(
          62,
          72,
          '<path d="M5 72V45Q4 32 18 31V8Q18-4 30 4L35 28 45 22Q58 20 60 34L57 63 45 72Z" fill="#d89969"/><path d="M29 11 32 37M20 36 24 50M43 32 43 47" fill="none" stroke="#a86950" stroke-width="4" stroke-linecap="round"/>',
        ),
      ],
      [
        'face.png',
        'robot-poster-head',
        svg(
          158,
          237,
          '<path d="M45 190v47h69v-47" fill="#d0b889"/><rect x="20" y="45" width="118" height="155" rx="35" fill="#b2c3bc" stroke="#345875" stroke-width="7"/><path d="M79 48V10" stroke="#345875" stroke-width="8"/><circle cx="79" cy="12" r="11" fill="#bd5f55"/><rect x="31" y="78" width="96" height="48" rx="15" fill="#345875"/><circle cx="53" cy="101" r="10" fill="#f4cd7b"/><circle cx="105" cy="101" r="10" fill="#f4cd7b"/><path d="M52 154H107M57 170H102" stroke="#345875" stroke-width="6"/><path d="M13 98H23M136 98H147" stroke="#345875" stroke-width="15"/>',
        ),
      ],
    ].map(([file, role, drawing]) => ({ url: root + file, role, svg: drawing }))
  }
  if (slug === 'bulk-01m7a6ryxev37nmwhww5me5hy0')
    return [
      {
        url: 'http://svgur.com/i/6f.svg',
        role: 'carousel-night-background',
        svg: svg(
          850,
          650,
          '<defs><radialGradient id="sky"><stop stop-color="#8d426c"/><stop offset="1" stop-color="#361d48"/></radialGradient></defs><rect width="850" height="650" fill="url(#sky)"/><ellipse cx="425" cy="540" rx="320" ry="54" fill="#231731"/>',
        ),
      },
      {
        url: 'http://svgur.com/i/4k.svg',
        role: 'carousel-striped-central-pole',
        svg: svg(
          25,
          390,
          '<defs><pattern id="stripe" width="25" height="55" patternUnits="userSpaceOnUse"><rect width="25" height="55" fill="#ffd691"/><path d="m-25 30 75-40M-25 65 75 10" stroke="#c55a92" stroke-width="12"/></pattern></defs><rect width="25" height="390" rx="6" fill="url(#stripe)"/>',
        ),
      },
      {
        url: 'http://svgur.com/i/6e.svg',
        role: 'carousel-horse-suspension-pole',
        svg: svg(
          95,
          155,
          '<path d="M47 0V155" stroke="#e9b87c" stroke-width="5"/><path d="M43 0V155" stroke="#ffdb99" stroke-width="2"/>',
        ),
      },
      {
        url: 'http://svgur.com/i/5o.svg',
        role: 'carousel-toy-horse',
        svg: svg(
          95,
          120,
          '<path d="M12 51 27 39 57 42 63 18 79 8 89 29 77 43 73 64 56 76 22 71 7 83 3 72 12 61Z" fill="#f7bcb0" stroke="#bf728e" stroke-width="3"/><path d="m64 21 7-19 5 17M67 36 58 26" stroke="#773567" stroke-width="6"/><path d="m22 70-9 32 12 2 13-30m20 0 13 30 12-5-13-34" fill="#f7bcb0" stroke="#bf728e" stroke-width="4"/><path d="M28 42Q47 58 60 43L57 64H32Z" fill="#96577e"/><circle cx="78" cy="23" r="2.5" fill="#4a284e"/><path d="M14 50Q-4 34 4 23" fill="none" stroke="#773567" stroke-width="8" stroke-linecap="round"/>',
        ),
      },
    ]
  if (slug === 'bulk-01m36mjdedtfk7kj2djf4kncgq') {
    const root = 'https://s3-us-west-2.amazonaws.com/s.cdpn.io/57971/'
    const tentacles = [
      svg(
        50,
        80,
        '<path d="M7 0H31Q24 25 30 42T44 69Q43 83 26 79 8 76 13 59 25 64 25 69 34 69 30 59 0 35 7 0Z" fill="black"/>',
      ),
      svg(
        50,
        80,
        '<path d="M15 0H38Q25 29 34 42 52 67 40 77 29 86 13 71 5 61 18 53 16 69 29 68 33 64 28 57 4 29 15 0Z" fill="black"/>',
      ),
      svg(
        50,
        80,
        '<path d="M5 0H27Q44 29 25 50 10 69 28 71 40 72 39 57 54 77 30 80 0 83 7 60 21 35 5 0Z" fill="black"/>',
      ),
      svg(
        80,
        80,
        '<path d="M5 0H28Q31 35 55 41 85 50 72 70 62 88 42 71 29 57 44 49 42 67 55 66 68 61 56 55 15 46 5 0Z" fill="black"/>',
      ),
    ]
    const assets = tentacles.map((drawing, i) => ({
      url: root + 'tentacle-' + (i + 1) + '.svg',
      role: 'octopus-tentacle-alpha-mask-' + (i + 1),
      svg: drawing,
    }))
    const icons = {
      'overlay.arrow-left.svg': '<path d="m65 15-35 35 35 35"/>',
      'overlay.arrow-right.svg': '<path d="m35 15 35 35-35 35"/>',
      'overlay.twitter.svg': '<path d="M20 75 80 15M35 15H80V60"/>',
      'overlay.thesuitcase.svg':
        '<rect x="12" y="30" width="76" height="55" rx="8"/><path d="M35 30V15H65V30M12 50H88"/>',
    }
    for (const [file, paths] of Object.entries(icons))
      assets.push({
        url: root + file,
        role: 'creator-navigation-' + file,
        svg: svg(
          100,
          100,
          '<g fill="none" stroke="#333" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">' +
            paths +
            '</g>',
        ),
      })
    return assets
  }
  throw new Error('UNKNOWN_RESPONSIVE_SCENE')
}
