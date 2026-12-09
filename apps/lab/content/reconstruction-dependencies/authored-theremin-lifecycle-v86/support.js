// Own gesture-only AudioContext lifecycle and output meter; no gyro/device permission.
const localThereminAudio={started:0,stopped:0,active:0,contexts:0};
function ensureThereminAudio(t){if(!t.audioCtx){const AudioCtx=window.AudioContext||window.webkitAudioContext;t.audioCtx=new AudioCtx();localThereminAudio.contexts++;t.setupMasterGain();}if(t.audioCtx.state==='suspended')t.audioCtx.resume().catch(error=>console.error(error));}
function stopThereminAudio(t){if(!t.osc||t.gainTimeout)return;const oscillator=t.osc;t.updateGain(0,()=>{t.setGain(0);t.setState({isPlaying:false});oscillator.stop();oscillator.disconnect();localThereminAudio.stopped++;localThereminAudio.active--;if(t.osc===oscillator)t.osc=null;});}
