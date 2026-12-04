(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

(function () {
  let isd = document.createElement("div");
  isd.innerHTML = `
  By <a style="color:inherit;" target="_blank" href="https://gotibo.fr/">Tibo</a>, on <a style="color:inherit;" target="_blank" href="https://codepen.io/Gthibaud">Codepen</a>
  `;
  isd.style =
  "font-family:arial; position:absolute; bottom:1em; right:2em; font-size: .8em; font-weight:800; color:inherit; padding:.2em .4em;";
  document.body.appendChild(isd);
})();
//# sourceURL=pen.js
  