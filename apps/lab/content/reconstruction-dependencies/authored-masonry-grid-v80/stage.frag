precision mediump float;
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
uniform vec2 uResolution;
uniform float uPointerDown;
void main(){vec2 q=vTextureCoord-.5;float radius=dot(q,q);vec2 uv=.5+q*(1.0-.24*uPointerDown*radius);vec2 split=normalize(q+vec2(.0001))*.004*uPointerDown;vec4 middle=texture2D(uSampler,uv);gl_FragColor=vec4(texture2D(uSampler,uv+split).r,middle.g,texture2D(uSampler,uv-split).b,middle.a);}
