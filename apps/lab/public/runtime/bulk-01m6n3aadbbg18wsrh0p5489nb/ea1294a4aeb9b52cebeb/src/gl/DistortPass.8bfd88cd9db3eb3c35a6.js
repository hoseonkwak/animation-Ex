import { Uniform } from 'wtc-gl';
import { PostPass } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/PostPass.7bc024b5977ff088fd72.js';
import { distortFrag as fragment } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/post/distort.6d5e1587c21d5e3f35cd.js';
const DISABLED_LAYER = { enabled: false, axis: 'x', cells: 1, strength: 0 };
/**
 * Reeded-glass refraction over a ping-pong Framebuffer: each cell is a rib
 * with a half-cylinder profile; the view ray is refracted through its normal
 * (IOR 1.52) and projected over `strength` onto the background. Both panes
 * run in one pass — their uv offsets are summed into a single background
 * sample. Chainable: pass stayInFbo to keep the result in the fbo.
 */
export class DistortPass extends PostPass {
    constructor(gl, { dither = false } = {}) {
        const layerUniforms = (i) => ({
            [`u_on${i}`]: new Uniform({ name: `u_on${i}`, value: 0, kind: 'float' }),
            [`u_axis${i}`]: new Uniform({ name: `u_axis${i}`, value: 0, kind: 'float' }),
            [`u_cells${i}`]: new Uniform({ name: `u_cells${i}`, value: 4, kind: 'float' }),
            [`u_strength${i}`]: new Uniform({ name: `u_strength${i}`, value: 0, kind: 'float' }),
            [`u_bulge${i}`]: new Uniform({ name: `u_bulge${i}`, value: 1, kind: 'float' }),
            [`u_soft${i}`]: new Uniform({ name: `u_soft${i}`, value: 0, kind: 'float' }),
            [`u_shading${i}`]: new Uniform({ name: `u_shading${i}`, value: 0, kind: 'float' }),
            [`u_jitter${i}`]: new Uniform({ name: `u_jitter${i}`, value: 0, kind: 'float' }),
            [`u_blend${i}`]: new Uniform({ name: `u_blend${i}`, value: 0, kind: 'float' })
        });
        super(gl, {
            fragment,
            dither,
            uniforms: {
                u_lightDir: new Uniform({ name: 'u_lightDir', value: [0.4, 0.4, 0.82], kind: 'float_vec3' }),
                u_specIntensity: new Uniform({ name: 'u_specIntensity', value: 0, kind: 'float' }),
                u_specPower: new Uniform({ name: 'u_specPower', value: 40, kind: 'float' }),
                u_waveAmp: new Uniform({ name: 'u_waveAmp', value: 0, kind: 'float' }),
                u_waveScale: new Uniform({ name: 'u_waveScale', value: 1, kind: 'float' }),
                u_wavePhase: new Uniform({ name: 'u_wavePhase', value: 0, kind: 'float' }),
                u_waveOffset: new Uniform({ name: 'u_waveOffset', value: [0, 0], kind: 'float_vec2' }),
                ...layerUniforms(1),
                ...layerUniforms(2)
            }
        });
    }
    setLayer(i, layer) {
        const { enabled = true, axis, cells, strength, bulge = 1, soft = 0, shading = 0, jitter = 0, blend = 0 } = layer;
        this.u[`u_on${i}`].value = enabled ? 1 : 0;
        this.u[`u_axis${i}`].value = axis === 'y' ? 1 : 0;
        this.u[`u_cells${i}`].value = cells;
        this.u[`u_strength${i}`].value = strength;
        this.u[`u_bulge${i}`].value = bulge;
        this.u[`u_soft${i}`].value = soft;
        this.u[`u_shading${i}`].value = shading;
        this.u[`u_jitter${i}`].value = jitter;
        this.u[`u_blend${i}`].value = blend;
    }
    render(renderer, fbo, { layer1, layer2 = DISABLED_LAYER, lightDir = [0.4, 0.4, 0.82], specIntensity = 0, specPower = 40, waveAmp = 0, waveScale = 1, wavePhase = 0, waveOffset = [0, 0], ...output }) {
        this.setLayer(1, layer1);
        this.setLayer(2, layer2);
        this.u.u_lightDir.value = lightDir;
        this.u.u_specIntensity.value = specIntensity;
        this.u.u_specPower.value = specPower;
        this.u.u_waveAmp.value = waveAmp;
        this.u.u_waveScale.value = waveScale;
        this.u.u_wavePhase.value = wavePhase;
        this.u.u_waveOffset.value = waveOffset;
        this.blit(renderer, fbo, output);
    }
}
