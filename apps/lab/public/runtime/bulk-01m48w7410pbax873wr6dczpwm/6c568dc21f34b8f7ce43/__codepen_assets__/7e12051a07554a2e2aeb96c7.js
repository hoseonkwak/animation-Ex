(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

// window.addEventListener("load", () => {
//  new Sign().print(document.body);
// });

class Sign {
  constructor(attr = {}) {
    attr = {
      ...attr,
      ...{
        href: "https://generoso.dev",
        innerText: "@mtsgeneroso",
        target: "_blank",
        style: {
          fontFamily: 'monospace',
          fontSize: '18px',
          fontWeight: 'bold',
          textDecoration: 'none',
          color: 'rgba(255,255,255,.75)',
          boxSizing: 'border-box',
          display: 'block',
          position: 'fixed',
          padding: '16px',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)' } } };



    this.$el = this.create();
    this.$el = this.applyAttributes(this.$el, attr);
    return this;
  }

  create() {
    return document.createElement("a");
  }

  applyAttributes($a, attr) {
    $a.href = attr.href;
    $a.innerText = attr.innerText;
    $a.target = attr.target;
    Object.assign($a.style, attr.style);
    return $a;
  }

  print($container) {
    $container.appendChild(this.$el);
  }}
//# sourceURL=pen.js
  