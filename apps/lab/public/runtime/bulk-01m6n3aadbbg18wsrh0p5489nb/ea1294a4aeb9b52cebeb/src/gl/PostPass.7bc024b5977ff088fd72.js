import { Mesh, Program, Triangle, Uniform } from 'wtc-gl';
import { fullscreenVert as vertex } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/shaders/post/fullscreen.b7c275950cb429985f53.js';
/**
 * Base for fullscreen post passes over a ping-pong Framebuffer.
 * Provides the triangle mesh, u_input / u_dither uniforms, and blit():
 * one draw reading fbo.read into the screen, a target, or back into the fbo.
 */
export class PostPass {
    dither;
    mesh;
    u;
    constructor(gl, { fragment, uniforms = {}, dither = false }) {
        this.dither = dither;
        this.u = {
            u_input: new Uniform({ name: 'u_input', value: undefined, kind: 'texture' }),
            u_dither: new Uniform({ name: 'u_dither', value: 0, kind: 'float' }),
            ...uniforms
        };
        const program = new Program(gl, {
            vertex,
            fragment,
            uniforms: this.u,
            depthTest: false,
            depthWrite: false
        });
        this.mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
    }
    blit(renderer, fbo, { target = null, stayInFbo = false }) {
        const dest = stayInFbo ? fbo.write : target;
        this.u.u_dither.value = !dest && this.dither ? 1 : 0;
        this.u.u_input.value = fbo.read.texture;
        renderer.render({ scene: this.mesh, target: dest });
        if (stayInFbo)
            fbo.swap();
    }
}
