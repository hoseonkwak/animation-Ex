import { Drawable, Framebuffer, Plane } from 'wtc-gl';
import { BlurPass } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/BlurPass.dd2397d851220b559c8c.js';
import { PipelineFramebuffer, pickTexdepth } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/PipelineFramebuffer.17e5ba991f0298bbb987.js';
import { DistortPass } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/DistortPass.8bfd88cd9db3eb3c35a6.js';
import { Sketch } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/gl/Sketch.607ff88806df056bb565.js';
import { hexToRgb } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/utils/color.5ca5229026939468acea.js';
import { buildCircles, disposeCircles, setPalette, updateCircles } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/circles.0bc84d6cee4439a2244d.js';
import { createControls } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/controls.669916c3ab754b9dcb42.js';
import { clonePreset, randomPresetName } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/presets.edc2c1036f44b4eee670.js';
// Start somewhere different every load.
const initialPreset = randomPresetName();
const config = clonePreset(initialPreset);
const container = document.querySelector('#app');
if (!container)
    throw new Error('Missing #app container');
let scene;
let geometry;
let circles = [];
let blur;
let distort;
let fbo = null;
let texdepth;
// The whole pipeline renders at physical resolution / blurDownsample.
function allocFramebuffer(ctx) {
    const width = Math.max(1, Math.round((ctx.width * ctx.dpr) / config.blurDownsample));
    const height = Math.max(1, Math.round((ctx.height * ctx.dpr) / config.blurDownsample));
    if (fbo) {
        fbo.resize(width, height);
    }
    else {
        fbo = new PipelineFramebuffer(ctx.gl, { width, height, dpr: 1, texdepth, depth: true });
    }
    blur.setResolution(width, height);
}
function rebuild(ctx) {
    disposeCircles(scene, circles);
    circles = buildCircles(ctx.gl, scene, geometry, config);
}
new Sketch({
    container,
    onInit(ctx) {
        scene = new Drawable(ctx.gl);
        geometry = new Plane(ctx.gl, { width: 1, height: 1 });
        texdepth = pickTexdepth(ctx.gl);
        const dither = texdepth === Framebuffer.TEXTYPE_UNSIGNED_BYTE;
        blur = new BlurPass(ctx.gl, { dither });
        distort = new DistortPass(ctx.gl, { dither });
        circles = buildCircles(ctx.gl, scene, geometry, config);
        createControls(config, initialPreset, {
            onRebuild: () => rebuild(ctx),
            onPaletteChange: () => setPalette(circles, config.palette),
            onDownsampleChange: () => allocFramebuffer(ctx)
        });
    },
    onResize(ctx) {
        allocFramebuffer(ctx);
    },
    onFrame(ctx, _delta, time) {
        if (!fbo)
            return;
        const fb = fbo;
        updateCircles(circles, time, config, ctx.width, ctx.height);
        // Opaque background clear — transparent clears would bake wrong
        // destination alpha into the texture the blur then samples.
        const [r, g, b] = hexToRgb(config.background);
        ctx.gl.clearColor(r, g, b, 1);
        ctx.renderer.render({ scene, camera: ctx.camera, target: fb.write });
        fb.swap();
        // Blur, then both glass layers in a single pass — their refraction
        // offsets sum into one background sample, and both ride the shared wave,
        // which bends the ribs themselves, not the underlying texture.
        const anyDistort = config.distort1.enabled || config.distort2.enabled;
        const waveAmp = config.wave.enabled ? config.wave.amp : 0;
        const wavePhase = config.wave.phase + time * config.wave.phaseSpeed;
        const waveOffset = [time * config.wave.moveX, time * config.wave.moveY];
        const { azimuth, elevation } = config.light;
        const lightDir = [
            Math.cos(azimuth) * Math.cos(elevation),
            Math.sin(azimuth) * Math.cos(elevation),
            Math.sin(elevation)
        ];
        blur.render(ctx.renderer, fb, { sigma: config.blurSigma, stayInFbo: anyDistort });
        if (anyDistort) {
            const shared = {
                lightDir,
                specIntensity: config.light.intensity,
                specPower: config.light.gloss,
                waveAmp,
                waveScale: config.wave.scale,
                wavePhase,
                waveOffset
            };
            // Sequential mode only differs when both layers are on: layer 2
            // refracts layer 1's output (exact) instead of summing offsets.
            if (config.distortPasses === 2 && config.distort1.enabled && config.distort2.enabled) {
                distort.render(ctx.renderer, fb, { ...shared, layer1: config.distort1, stayInFbo: true });
                distort.render(ctx.renderer, fb, { ...shared, layer1: config.distort2 });
            }
            else {
                distort.render(ctx.renderer, fb, { ...shared, layer1: config.distort1, layer2: config.distort2 });
            }
        }
    }
});
