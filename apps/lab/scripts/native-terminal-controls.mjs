export function renderTerminalTemplate({ data }) {
  if (!Array.isArray(data) || data.length > 64) throw new Error('INVALID_TERMINAL_TEMPLATE_DATA')
  const escape = (value) =>
    String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
  const keys = data
    .map((item) => {
      if (!item.val) return "<div class='pad-btn--blnk'></div>"
      const value = escape(item.val),
        dots = Math.max(0, Math.min(8, Number(item.dots) || 0))
      return (
        "<button class='pad-btn' key='" +
        value +
        "'>" +
        value +
        "<span class='pad-btn__bdr bdr--tp'></span><span class='pad-btn__bdr bdr--rt'></span><span class='pad-btn__bdr bdr--bt'></span><span class='pad-btn__bdr bdr--lt'></span><div class='pad-btn__sqrs'>" +
        "<span class='pad-btn__sqr'></span>".repeat(dots) +
        '</div></button>'
      )
    })
    .join('')
  return (
    "<header class='terminal-title'><span>admin terminal r75_zone 24</span><h3>access code required</h3></header><div class='seq-pad'><span class='seq-pad__cnr cnr--tp-lt'></span><span class='seq-pad__cnr cnr--tp-rt'></span><span class='seq-pad__cnr cnr--bt-lt'></span><span class='seq-pad__cnr cnr--bt-rt'></span><div class='seq-pad__inr'>" +
    keys +
    "</div></div><div class='terminal-footer'><button class='btn--clr' pad-actn-clr>reset</button><span class='verify-msg' pad-actn-msg></span><span class='terminal-load-bar'></span></div>"
  )
}
export function repairTerminalTemplate(html) {
  const needle = 'this.template = _.template(this.opts.template);'
  if (
    !html.includes('var terminalTpl =') ||
    !html.includes('var PanelView = Backbone.View.extend') ||
    html.split(needle).length !== 2
  )
    throw new Error('TERMINAL_TEMPLATE_SOURCE_CHANGED')
  return html.replace(
    needle,
    () => `this.template = (${renderTerminalTemplate.toString().replace(/\r?\n/g, '\r\n')});`,
  )
}
