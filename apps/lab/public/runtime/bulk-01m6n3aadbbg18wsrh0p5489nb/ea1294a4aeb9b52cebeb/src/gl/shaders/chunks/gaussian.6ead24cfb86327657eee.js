export const gaussianChunk = /*glsl*/ `float gaussianWeight(float x, float sigma) {
  return exp(-0.5 * (x * x) / (sigma * sigma));
}
`;
