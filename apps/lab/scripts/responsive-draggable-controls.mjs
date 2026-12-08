/* global innerWidth, innerHeight, anime */
export function openResponsiveDraggableMenu() {
  this.status = 'open'
  const head = this.first
  const rect = head.$element[0].getBoundingClientRect()
  const children = []
  for (let current = head.next; current && children.length < 64; current = current.next)
    children.push(current)
  if (children.length >= 64) throw new Error('MENU_ITEM_LIMIT_EXCEEDED')
  const horizontalSpace = Math.max(rect.left, innerWidth - rect.right)
  const verticalSpace = Math.max(rect.top, innerHeight - rect.bottom)
  const horizontal = horizontalSpace >= children.length * 50
  const direction = horizontal
    ? rect.left > innerWidth - rect.right
      ? -1
      : 1
    : rect.top > innerHeight - rect.bottom
      ? -1
      : 1
  const gap = Math.min(
    50,
    (horizontal ? horizontalSpace : verticalSpace) / Math.max(1, children.length),
  )
  const left = parseFloat(head.$element.css('left')) || 0
  const top = parseFloat(head.$element.css('top')) || 0
  children.forEach((item, index) =>
    anime({
      targets: item.$element[0],
      left: left + (horizontal ? direction * (index + 1) * gap : 0),
      top: top + (!horizontal ? direction * (index + 1) * gap : 0),
      duration: 500,
    }),
  )
}
export function repairResponsiveDraggableMenu(html) {
  const open = /\n {2}open\(\) \{[\s\S]*?\n {2}\}\n\n {2}close\(\)/
  const draggable =
    /item[.]\$element[.]draggable\([\s\S]*?item[.]next[.]moveTo\(item\);[\s\S]*?\}\s*\}\s*\);/
  if (!open.test(html) || !draggable.test(html) || !html.includes('class Menu {'))
    throw new Error('DRAGGABLE_MENU_SOURCE_CHANGED')
  const body = openResponsiveDraggableMenu
    .toString()
    .replace(/\r?\n/g, '\r\n')
    .slice(openResponsiveDraggableMenu.toString().replace(/\r?\n/g, '\r\n').indexOf('{'))
  return html
    .replace(open, () => `\n  open() ${body}\n\n  close()`)
    .replace(
      draggable,
      () =>
        `item.$element.draggable({start: function(){menu.close();item.isMoving=true;},drag: function(){if(item.next)item.next.updatePosition();},stop: function(){item.isMoving=false;if(item.next)item.next.moveTo(item);}});`,
    )
}
