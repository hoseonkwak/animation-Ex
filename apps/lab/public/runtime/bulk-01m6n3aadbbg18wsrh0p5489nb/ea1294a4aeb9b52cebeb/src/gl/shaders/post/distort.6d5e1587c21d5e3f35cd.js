import { ditherChunk } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/chunks/dither.76836debb9f36caf3549.js';
import { hashChunk } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/chunks/hash.e7926d7315f6260b3312.js';
export const distortFrag = /*glsl*/ `#version 300 es
precision highp float;

// Two reeded / fluted glass panes in front of the input texture, evaluated in
// a single pass. Each cell is a rib with a curved cross-section: the surface
// normal is derived from the profile, a straight-on view ray is refracted
// through it with a glass IOR, and the bent ray is projected over strength
// (the glass-to-background distance) to find the sample offset. The same
// normal drives a specular highlight and groove darkening.
//
// The two layers each produce a 2-channel uv offset; the offsets are summed
// and the background sampled once. This is an additive approximation of
// running the panes as sequential passes — layer 1's offset is evaluated at
// the true uv rather than layer 2's shifted uv — but the shading terms were
// additive to begin with, so they compose exactly. One fullscreen roundtrip
// instead of two.
//
// The wave bends the GLASS, not the background: the plane is foliated by
// shifted copies of a guide curve x = f(y) (two detuned sines), and each
// pixel's rib coordinate is which copy it lies on — the sheared coordinate
// s = p.x - f(p.y), slope-corrected so rib width stays constant
// perpendicular to the wave. Unlike a closest-point solve against a single
// curve, this is fold-free and bounded everywhere on screen. The refraction
// throws along the local curve normal, while the underlying texture is only
// ever sampled at its true uv plus the summed refraction offsets.
uniform sampler2D u_input;
uniform vec3 u_lightDir;   // normalized direction toward the light
uniform float u_specIntensity; // specular highlight strength
uniform float u_specPower; // specular exponent — higher = tighter, glossier
uniform float u_waveAmp;   // glass wave amplitude, in uv space (0 = straight ribs)
uniform float u_waveScale; // glass wave frequency, waves across the screen
uniform float u_wavePhase; // glass wave phase offset
uniform vec2 u_waveOffset; // uv-space translation of the glass pattern
uniform float u_dither;

// Per-layer params. on = 0 removes the layer entirely (offset and shading).
uniform float u_on1;
uniform float u_axis1;     // 0 = ribs run vertically (cells along x), 1 = horizontal
uniform float u_cells1;
uniform float u_strength1; // glass-to-background distance, in uv space
uniform float u_bulge1;    // rib profile height: 0 = flat pane, 1 = half-cylinder
uniform float u_soft1;     // ridge profile: 0 = hard creases, 1 = smooth sine ripple
uniform float u_shading1;  // groove darkening amount
uniform float u_jitter1;   // per-cell random offset, in uv space
uniform float u_blend1;    // edge fade, as a fraction of a cell (anti-alias)

uniform float u_on2;
uniform float u_axis2;
uniform float u_cells2;
uniform float u_strength2;
uniform float u_bulge2;
uniform float u_soft2;
uniform float u_shading2;
uniform float u_jitter2;
uniform float u_blend2;

in vec2 v_uv;
out vec4 color;

${hashChunk}
${ditherChunk}

const float IOR = 1.52; // crown glass
const float TAU = 6.28318530718;

// Guide curve x = f(t) and its derivative: a base sine plus a detuned
// second harmonic for an organic, non-repeating undulation.
float waveF(float t) {
  float w1 = u_waveScale * TAU;
  float w2 = u_waveScale * TAU * 2.7;
  return u_waveAmp * (sin(t * w1 + u_wavePhase) + 0.35 * sin(t * w2 + u_wavePhase * 1.3 + 1.7));
}

float waveDf(float t) {
  float w1 = u_waveScale * TAU;
  float w2 = u_waveScale * TAU * 2.7;
  return u_waveAmp * (w1 * cos(t * w1 + u_wavePhase) + 0.35 * w2 * cos(t * w2 + u_wavePhase * 1.3 + 1.7));
}

struct Pane {
  vec2 offset;  // uv-space sample displacement
  float shade;  // additive rgb term: specular minus groove darkening
};

Pane pane(
  float on, float axis, float cells, float strength, float bulge,
  float soft, float shading, float jitter, float blend
) {
  // Rib space: p.x runs across the ribs, p.y along them. The offset slides
  // the glass pattern over the (stationary) background.
  vec2 p = mix(v_uv, v_uv.yx, axis) + mix(u_waveOffset, u_waveOffset.yx, axis);

  // Wavy glass space: p lies on exactly one shifted copy of the guide curve;
  // s says which one. tangent.y = 1/sqrt(1 + f'^2) is the slope cosine —
  // scaling by it measures rib width perpendicular to the wave. Only the
  // glass shape lives here — the background texture is never re-mapped.
  float df = waveDf(p.y);
  vec2 tangent = normalize(vec2(df, 1.0));
  vec2 normalDir = vec2(tangent.y, -tangent.x);
  float s = (p.x - waveF(p.y)) * tangent.y;

  float scaled = s * cells;
  float id = floor(scaled);
  float local = fract(scaled);
  float c = local * 2.0 - 1.0; // -1..1 across the rib

  // Normal from the surface slope, morphing between two profiles: a
  // half-cylinder (slope goes vertical at the edge — hard creases between
  // ribs) and a cosine ripple (slope eases to zero at the edge — smooth
  // rolled-glass waves).
  float h = sqrt(max(1.0 - c * c, 1e-4));
  float slopeHard = c / h;
  float slopeSoft = 1.5708 * sin(3.14159265 * c);
  float slope = bulge * mix(slopeHard, slopeSoft, soft);
  vec2 n = normalize(vec2(slope, 1.0));

  // Refract the view ray in the rib cross-section plane and project it
  // onto the background plane.
  vec3 r = refract(vec3(0.0, 0.0, -1.0), vec3(n.x, 0.0, n.y), 1.0 / IOR);
  float offset = (r.x / max(abs(r.z), 1e-3)) * strength;
  offset += (hash11(id) - 0.5) * jitter;

  // Optional edge fade — mostly useful as a touch of anti-aliasing on the
  // rib boundaries; the boundary discontinuity itself is what reads as glass.
  float edge = smoothstep(0.0, blend, local) * smoothstep(1.0, 1.0 - blend, local);
  offset *= edge;

  // The refraction throws along the local curve normal, mapped back from rib
  // space to uv space.
  vec2 dir = mix(normalDir, normalDir.yx, axis);

  // Full surface normal in screen space: the cross-section slope tilts the
  // normal along the (wave-following) cross-rib direction, so highlights
  // undulate with the glass. Blinn-Phong specular against the shared light,
  // plus slight groove darkening where the surface turns away. Both vanish
  // on a flat pane.
  vec3 N = normalize(vec3(slope * dir, 1.0));
  vec3 H = normalize(u_lightDir + vec3(0.0, 0.0, 1.0)); // view is straight-on
  float spec = pow(max(dot(N, H), 0.0), u_specPower) * u_specIntensity;
  float groove = 1.0 - n.y;

  return Pane(dir * offset * on, (spec - groove * 0.4 * shading) * on);
}

void main() {
  Pane p1 = pane(u_on1, u_axis1, u_cells1, u_strength1, u_bulge1, u_soft1, u_shading1, u_jitter1, u_blend1);
  Pane p2 = pane(u_on2, u_axis2, u_cells2, u_strength2, u_bulge2, u_soft2, u_shading2, u_jitter2, u_blend2);

  color = texture(u_input, v_uv + p1.offset + p2.offset);
  color.rgb += p1.shade + p2.shade;

  color.rgb = dither8(color.rgb, gl_FragCoord.xy, u_dither);
}
`;
