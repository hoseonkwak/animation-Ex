(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

const TXT = 'watch me code this',
_LNK = document.createElement('a');

_LNK.textContent = _LNK.dataset.txt = TXT;
_LNK.href = `https://youtu.be/${ID}`;
_LNK.setAttribute('target', '_blank');
document.body.appendChild(_LNK);
_LNK.setAttribute('id', 'btn--yp');
//# sourceURL=pen.js
  