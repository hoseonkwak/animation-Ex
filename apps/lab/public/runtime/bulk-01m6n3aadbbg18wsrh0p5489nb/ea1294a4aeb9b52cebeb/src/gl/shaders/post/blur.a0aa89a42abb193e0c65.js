import { ditherChunk } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/chunks/dither.76836debb9f36caf3549.js';
import { gaussianChunk } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/chunks/gaussian.6ead24cfb86327657eee.js';
export const blurFrag = /*glsl*/ `#version 300 es
precision highp float;

// One axis of a separable gaussian blur. Run twice: u_direction (1,0) then (0,1).
// u_resolution is the size of the texture being sampled, in physical pixels.
uniform sampler2D u_input;
uniform vec2 u_resolution;
uniform vec2 u_direction;
uniform float u_sigma;
uniform float u_dither;

in vec2 v_uv;
out vec4 color;

${gaussianChunk}
${ditherChunk}

const int MAX_RADIUS = 96;

void main() {
  if (u_sigma < 0.01) {
    color = texture(u_input, v_uv);
  } else {
    vec2 texel = u_direction / u_resolution;
    int radius = int(min(ceil(u_sigma * 3.0), float(MAX_RADIUS)));

    float w0 = gaussianWeight(0.0, u_sigma);
    vec4 accum = texture(u_input, v_uv) * w0;
    float total = w0;

    // Each pair of adjacent taps collapses into one fetch: sampling between
    // texels i and i+1, offset in proportion to their weights, makes the
    // hardware's linear filter compute the weighted sum — half the fetches
    // for an identical kernel. Requires a linearly-filtered input.
    for (int i = 1; i <= MAX_RADIUS; i += 2) {
      if (i > radius) break;
      float w1 = gaussianWeight(float(i), u_sigma);
      float w2 = i < radius ? gaussianWeight(float(i + 1), u_sigma) : 0.0;
      float w = w1 + w2;
      vec2 offset = texel * (float(i) + w2 / w);
      accum += (texture(u_input, v_uv + offset) + texture(u_input, v_uv - offset)) * w;
      total += w * 2.0;
    }

    color = accum / total;
  }

  color.rgb = dither8(color.rgb, gl_FragCoord.xy, u_dither);
}
`;
