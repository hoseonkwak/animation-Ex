import { Camera, Renderer, Vec2, Vec3 } from 'wtc-gl';
/**
 * Minimal sketch runner: owns the renderer, an orthographic camera in
 * CSS-pixel units (origin at screen centre), the rAF loop and resize /
 * visibility handling. Pages provide onInit / onFrame / onResize.
 */
export class Sketch {
    renderer;
    gl;
    camera;
    ctx;
    #options;
    #raf = 0;
    #last = null;
    #time = 0;
    #playing = false;
    #resizeTimer = 0;
    constructor(options) {
        this.#options = options;
        this.renderer = new Renderer({
            webgl: 2,
            dpr: options.dpr ?? Math.min(window.devicePixelRatio, 2),
            alpha: false,
            antialias: false
        });
        this.gl = this.renderer.gl;
        this.camera = new Camera({ left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 100 });
        this.camera.position = new Vec3(0, 0, 10);
        const canvas = this.gl.canvas;
        Object.assign(canvas.style, {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            display: 'block'
        });
        options.container.appendChild(canvas);
        this.ctx = {
            renderer: this.renderer,
            gl: this.gl,
            camera: this.camera,
            width: 0,
            height: 0,
            dpr: this.renderer.dpr
        };
        this.#applySize();
        options.onInit?.(this.ctx);
        options.onResize?.(this.ctx);
        window.addEventListener('resize', this.#onWindowResize);
        document.addEventListener('visibilitychange', this.#onVisibility);
        this.play();
    }
    play() {
        if (this.#playing)
            return;
        this.#playing = true;
        this.#last = null;
        this.#raf = requestAnimationFrame(this.#tick);
    }
    pause() {
        this.#playing = false;
        cancelAnimationFrame(this.#raf);
    }
    destroy() {
        this.pause();
        window.removeEventListener('resize', this.#onWindowResize);
        document.removeEventListener('visibilitychange', this.#onVisibility);
        clearTimeout(this.#resizeTimer);
        this.gl.canvas.remove();
    }
    #tick = (now) => {
        if (!this.#playing)
            return;
        // First frame after play/resume gets a zero delta — no time jump.
        const delta = this.#last === null ? 0 : (now - this.#last) / 1000;
        this.#last = now;
        this.#time += delta;
        this.#options.onFrame?.(this.ctx, delta, this.#time);
        this.#raf = requestAnimationFrame(this.#tick);
    };
    #applySize() {
        const width = this.#options.container.clientWidth || window.innerWidth;
        const height = this.#options.container.clientHeight || window.innerHeight;
        this.ctx.width = width;
        this.ctx.height = height;
        this.renderer.dimensions = new Vec2(width, height);
        this.camera.orthographic({
            left: -width / 2,
            right: width / 2,
            bottom: -height / 2,
            top: height / 2,
            near: 0.1,
            far: 100
        });
    }
    #onWindowResize = () => {
        clearTimeout(this.#resizeTimer);
        this.#resizeTimer = window.setTimeout(() => {
            this.#applySize();
            this.#options.onResize?.(this.ctx);
        }, 150);
    };
    #onVisibility = () => {
        if (document.hidden)
            this.pause();
        else
            this.play();
    };
}
