export const circleChunk = /*glsl*/ `// Soft-edged disc in 0..1 uv space. feather is the width of the falloff
// as a fraction of the radius (0 = hard edge, 1 = fades from the centre).
float softDisc(vec2 uv, float feather) {
  float d = length(uv - 0.5) * 2.0;
  return 1.0 - smoothstep(1.0 - feather, 1.0, d);
}
`;
