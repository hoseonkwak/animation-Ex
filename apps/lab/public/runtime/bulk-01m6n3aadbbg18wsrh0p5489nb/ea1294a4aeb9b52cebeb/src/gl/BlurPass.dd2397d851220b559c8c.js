import { Uniform } from 'wtc-gl';
import { PostPass } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/PostPass.7bc024b5977ff088fd72.js';
import { blurFrag as fragment } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/post/blur.a0aa89a42abb193e0c65.js';
/**
 * Reusable 2-pass separable gaussian blur over a ping-pong Framebuffer:
 * horizontal pass back into the FBO, vertical pass to the target
 * (screen by default, or stayInFbo for a following pass).
 */
export class BlurPass extends PostPass {
    constructor(gl, { dither = false } = {}) {
        super(gl, {
            fragment,
            dither,
            uniforms: {
                u_resolution: new Uniform({ name: 'u_resolution', value: [1, 1], kind: 'float_vec2' }),
                u_direction: new Uniform({ name: 'u_direction', value: [1, 0], kind: 'float_vec2' }),
                u_sigma: new Uniform({ name: 'u_sigma', value: 0, kind: 'float' })
            }
        });
    }
    /** Physical pixel size of the framebuffer being blurred. */
    setResolution(width, height) {
        this.u.u_resolution.value = [width, height];
    }
    render(renderer, fbo, { sigma, ...output }) {
        this.u.u_sigma.value = sigma;
        // Horizontal: fbo.read → fbo.write, swap
        this.u.u_direction.value = [1, 0];
        this.blit(renderer, fbo, { stayInFbo: true });
        // Vertical: fbo.read → output (screen by default)
        this.u.u_direction.value = [0, 1];
        this.blit(renderer, fbo, output);
    }
}
