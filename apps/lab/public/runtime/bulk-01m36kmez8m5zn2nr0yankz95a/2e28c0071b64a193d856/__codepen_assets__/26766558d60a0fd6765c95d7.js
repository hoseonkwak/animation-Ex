(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

window.penEnv = function () {
  var width = window.innerWidth;
  var height = window.innerHeight;

  var environments = {
    '741,417': 'picked',
    '1553,621': 'featured',
    '726,408': 'thumbnail' };


  return environments[[width, height].join()] || null;
}();

if (window.penEnv) {
  document.body.classList.add(
  `pen-is-${window.penEnv}`);

}
//# sourceURL=pen.js
  