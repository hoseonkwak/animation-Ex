// Newly authored CC0 interface glyphs; no upstream icon-font assets are copied.
export function responsiveInterfaceIconV1(name) {
  const paths = {
    'chevron-back-outline': '<path d="m15 4-8 8 8 8"/>',
    'chevron-forward-outline': '<path d="m9 4 8 8-8 8"/>',
    close: '<path d="m5 5 14 14M5 19 19 5"/>',
    pause: '<path d="M8 4V20M16 4V20" stroke-width="4"/>',
    play: '<path d="M7 3v18l14-9Z" fill="black"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    home: '<path d="m2 11 10-9 10 9M5 9v13h14V9M10 22v-8h4v8"/>',
    person: '<circle cx="12" cy="7" r="4"/><path d="M3 22v-2a9 9 0 0 1 18 0v2Z"/>',
    settings:
      '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3"/>',
    'color-palette':
      '<path d="M21 11a10 10 0 1 0-10 11h3a3 3 0 0 0 0-6h-1a2 2 0 0 1 0-4h6a2 2 0 0 0 2-1Z"/><circle cx="7" cy="9" r="1" fill="black"/><circle cx="11" cy="5" r="1" fill="black"/><circle cx="16" cy="6" r="1" fill="black"/>',
    'logo-dribbble':
      '<circle cx="12" cy="12" r="10"/><path d="M3 7q10 10 18 9M7 3q10 7 10 17M2 13q10-9 20-5"/>',
    'fa-facebook-f': '<path d="M15 2H11a4 4 0 0 0-4 4v16M3 10h13"/>',
    'fa-github': '<path d="m8 5-6 7 6 7M16 5l6 7-6 7M14 3l-4 18"/>',
    'fa-twitter': '<path d="M4 20 20 4M8 4H20V16"/>',
  }
  const path = paths[name]
  if (!path) throw Error('UNKNOWN_RESPONSIVE_ICON ' + name)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    path +
    '</g></svg>'
  )
}
