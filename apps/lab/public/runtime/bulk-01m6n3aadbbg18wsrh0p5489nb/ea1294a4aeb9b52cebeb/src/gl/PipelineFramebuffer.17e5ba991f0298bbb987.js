import { Framebuffer, RenderTarget } from 'wtc-gl';
/**
 * Best renderable texture depth for gradient work on this GPU.
 *
 * Half float (RGBA16F) is the target: filterable in core WebGL2 and half the
 * bandwidth of full float, which the blur — being bandwidth-bound — cashes in
 * directly. Renderable under either float-buffer extension (EXT_color_buffer_float
 * implies 16F support). Falls back to bytes + dither.
 */
export function pickTexdepth(gl) {
    const renderable = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    return renderable ? Framebuffer.TEXTYPE_HALF_FLOAT_OES : Framebuffer.TEXTYPE_UNSIGNED_BYTE;
}
/**
 * Framebuffer with a WebGL2-correct half-float path. wtc-gl resolves the
 * HALF_FLOAT type correctly under WebGL2 but pairs it with the unsized RGBA
 * internal format, which WebGL2 rejects — HALF_FLOAT needs sized RGBA16F.
 * Only createFrameBuffer changes; everything else is inherited.
 *
 * TODO: upstream this into wtc-gl's Framebuffer.
 */
export class PipelineFramebuffer extends Framebuffer {
    // Explicit constructor with locally-declared option types: where wtc-gl's
    // declaration files don't resolve (e.g. CodePen), a subclass of an untyped
    // base otherwise gets an implicit zero-arg constructor.
    constructor(gl, options) {
        super(gl, options);
    }
    createFrameBuffer() {
        const gl = this.gl;
        const internalFormat = this.type === gl.FLOAT ? gl.RGBA32F : this.type === gl.HALF_FLOAT ? gl.RGBA16F : gl.RGBA;
        return new RenderTarget(gl, {
            data: this.data,
            width: this.width * this.dpr,
            height: this.height * this.dpr,
            minFilter: this.minFilter,
            magFilter: this.magFilter,
            wrapS: this.wrap,
            wrapT: this.wrap,
            type: this.type,
            internalFormat,
            premultiplyAlpha: this.premultiplyAlpha,
            depth: this.depth,
            generateMipmaps: this.generateMipmaps
        });
    }
}
