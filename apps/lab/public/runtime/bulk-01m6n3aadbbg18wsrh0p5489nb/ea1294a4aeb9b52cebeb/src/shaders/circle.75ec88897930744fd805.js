import { circleChunk } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/chunks/circle.2ead6331d5e481d6a36e.js';
export const circleVert = /*glsl*/ `#version 300 es

in vec3 position;
in vec2 uv;

uniform mat4 u_modelViewMatrix;
uniform mat4 u_projectionMatrix;

out vec2 v_uv;

  void main() {
  v_uv = uv;
  gl_Position = u_projectionMatrix * u_modelViewMatrix * vec4(position, 1.0);
}
`;
export const circleFrag = /*glsl*/ `#version 300 es
precision highp float;

uniform vec3 u_color;
uniform float u_opacity;
uniform float u_feather;

in vec2 v_uv;
out vec4 color;

${circleChunk}

void main() {
  float alpha = softDisc(v_uv, u_feather) * u_opacity;
  color = vec4(u_color, alpha);
}
`;
