export const fullscreenVert = /*glsl*/ `#version 300 es

// Fullscreen-triangle passthrough. Deliberately declares no matrix
// uniforms so wtc-gl injects nothing and no camera is needed.
in vec3 position;
in vec2 uv;

out vec2 v_uv;

void main() {
  v_uv = uv;
  gl_Position = vec4(position, 1.0);
}
`;
