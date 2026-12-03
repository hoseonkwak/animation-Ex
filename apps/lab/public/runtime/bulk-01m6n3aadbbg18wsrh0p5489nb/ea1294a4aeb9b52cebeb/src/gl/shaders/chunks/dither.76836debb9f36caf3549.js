export const ditherChunk = /*glsl*/ `float ditherHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Breaks up 8-bit banding in smooth gradients. strength 0 disables.
vec3 dither8(vec3 color, vec2 fragCoord, float strength) {
  return color + (ditherHash12(fragCoord) - 0.5) * (1.0 / 255.0) * strength;
}
`;
