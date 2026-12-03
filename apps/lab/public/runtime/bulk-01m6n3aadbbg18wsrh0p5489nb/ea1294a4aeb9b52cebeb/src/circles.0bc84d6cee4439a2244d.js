import { Mesh, Program, Uniform } from 'wtc-gl';
import { hexToRgb } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/utils/color.5ca5229026939468acea.js';
import { mulberry32, range } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/utils/random.639cdbe049f1c7dac858.js';
import { circleFrag as fragment, circleVert as vertex } from '/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/shaders/circle.75ec88897930744fd805.js';
// Two incommensurate sines per axis — slow, organic, never visibly repeats.
function makeAxis(rng) {
    const f1 = range(rng, 0.01, 0.035) * Math.PI * 2;
    return {
        a1: range(rng, 0.5, 1),
        f1,
        p1: range(rng, 0, Math.PI * 2),
        a2: range(rng, 0.2, 0.5),
        f2: f1 * range(rng, 1.4, 2.2),
        p2: range(rng, 0, Math.PI * 2)
    };
}
export function buildCircles(gl, scene, geometry, cfg) {
    const rng = mulberry32(cfg.seed);
    const circles = [];
    for (let i = 0; i < cfg.count; i++) {
        const uniforms = {
            u_color: new Uniform({
                name: 'u_color',
                value: hexToRgb(cfg.palette[i % cfg.palette.length]),
                kind: 'float_vec3'
            }),
            u_opacity: new Uniform({ name: 'u_opacity', value: cfg.opacity, kind: 'float' }),
            u_feather: new Uniform({ name: 'u_feather', value: cfg.feather, kind: 'float' })
        };
        // depthTest stays on (with no depth writes) — wtc-gl's sorter drops
        // transparent programs that disable the depth test entirely.
        const program = new Program(gl, {
            vertex,
            fragment,
            uniforms,
            transparent: true,
            depthTest: true,
            depthWrite: false
        });
        const mesh = new Mesh(gl, { geometry, program });
        mesh.setParent(scene);
        circles.push({
            mesh,
            uniforms,
            base: { x: range(rng, -0.35, 0.35), y: range(rng, -0.35, 0.35) },
            radius: range(rng, cfg.radiusMin, cfg.radiusMax),
            x: makeAxis(rng),
            y: makeAxis(rng)
        });
    }
    return circles;
}
export function updateCircles(circles, time, cfg, width, height) {
    const minDim = Math.min(width, height);
    const t = time * cfg.driftSpeed;
    for (const c of circles) {
        const dx = c.x.a1 * Math.sin(t * c.x.f1 + c.x.p1) + c.x.a2 * Math.sin(t * c.x.f2 + c.x.p2);
        const dy = c.y.a1 * Math.sin(t * c.y.f1 + c.y.p1) + c.y.a2 * Math.sin(t * c.y.f2 + c.y.p2);
        c.mesh.position.x = c.base.x * width + dx * cfg.driftAmplitude * minDim;
        c.mesh.position.y = c.base.y * height + dy * cfg.driftAmplitude * minDim;
        const diameter = c.radius * minDim * 2;
        c.mesh.scale.x = diameter;
        c.mesh.scale.y = diameter;
        c.uniforms.u_opacity.value = cfg.opacity;
        c.uniforms.u_feather.value = cfg.feather;
    }
}
export function setPalette(circles, palette) {
    circles.forEach((c, i) => {
        c.uniforms.u_color.value = hexToRgb(palette[i % palette.length]);
    });
}
export function disposeCircles(scene, circles) {
    for (const c of circles)
        scene.removeChild(c.mesh);
}
