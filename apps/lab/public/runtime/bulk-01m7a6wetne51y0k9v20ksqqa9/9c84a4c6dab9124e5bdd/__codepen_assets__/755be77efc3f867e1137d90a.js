(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

var things = "<a id='pens' href='https://codepen.io/nosurprisethere/' class='fa fa-codepen' target='_blank'><span>my other Pens</span></a>";
document.body.innerHTML += things;
//# sourceURL=pen.js
  