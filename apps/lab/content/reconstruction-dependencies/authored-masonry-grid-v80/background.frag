precision mediump float;
uniform vec2 uPointerDiff;
void main(){vec2 q=mod(gl_FragCoord.xy-vec2(uPointerDiff.x,-uPointerDiff.y),50.0);float line=1.0-step(1.25,min(q.x,q.y));gl_FragColor=vec4(vec3(.012,.018,.035)+line*vec3(.02,.06,.12),1.0);}
