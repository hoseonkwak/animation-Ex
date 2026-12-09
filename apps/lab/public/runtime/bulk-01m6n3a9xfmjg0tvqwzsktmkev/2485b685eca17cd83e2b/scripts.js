const gsap = globalThis.gsap;
const Component = {
    el: {
        button: document.querySelector('.top-7-21-button'),
        canvas: document.querySelector('.top-7-21-stripes'),
        container: document.querySelector('.top-7-21-container'),
        hitZone: document.querySelector('.top-7-21-hit-zone'),
        loader: document.querySelector('.top-7-21-loader'),
        video: document.querySelector('.top-7-21-video'),
        videoContainer: document.querySelector('.top-7-21-video > div'),
    },
    interactive: false,
    ytPlayer: null,
    ytPlayerReady: false,
    init() {
        // LenisScroll.init()
        // gsap.registerPlugin(ScrollTrigger)
        this.handleVideo(() => {
            this.resizeContainer();
            this.handleStripes();
            gsap
                //
                .timeline({ defaults: { duration: 1.234 } })
                .set(this.el.video, { autoAlpha: 0 })
                .to(this.el.loader, { autoAlpha: 0, duration: 2.1, pointerEvents: 'none' });
        });
    },
    handleStartButton() {
        gsap.to(this.el.button, { duration: 0.5, opacity: 0, pointerEvents: 'none', scale: 1.5 });
        this.ytPlayer?.setVolume(100);
        this.ytPlayer?.playVideo();
        gsap.set(this.el.hitZone, { pointerEvents: 'auto' });
        gsap.to(this.el.video, { autoAlpha: 1, duration: 2.1 });
    },
    handleStripes() {
        const { container, canvas, button, hitZone } = Component.el;
        if (!container || !canvas || !hitZone) {
            throw new Error('Container, canvas or hit zone not found');
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Could not get 2D context');
        }
        const stripes = [];
        const pointer = {
            x: 0,
            y: 0,
            active: false,
            down: false,
        };
        window.__motionWhiteStripesState=()=>({interactive:this.interactive,ready:this.ytPlayerReady,pointer:{...pointer},stripeCount:stripes.length,pointCount:stripes.reduce((n,s)=>n+s.length,0),width:canvas.width,height:canvas.height,displacement:stripes.reduce((n,s)=>n+s.reduce((v,p)=>v+Math.abs(p.x-s[0].x),0),0),sample:[stripes[0],stripes[Math.floor(stripes.length/2)],stripes[stripes.length-1]].filter(Boolean).map(s=>s.filter((p,i)=>i%Math.max(1,Math.floor(s.length/8))===0).map(p=>({x:p.x,y:p.y,pinned:p.pinned}))) });
        const gravity = 0.521;
        const damping = 0.985;
        // const leftOffsetPercent = 12
        // const rightOffsetPercent = 12
        const topOffsetPercent = 0; // 4
        const bottomOffsetPercent = 4;
        const segmentLengthMin = 10;
        const segmentLengthMax = 21;
        const segmentLengthPercent = 2.1;
        const stripeHeightVariationMinPercent = 85;
        const stripeHeightVariationMaxPercent = 92;
        const lineWidthMin = 1;
        const lineWidthMax = 210; // 3
        const lineToSpacingRatio = 0.9;
        const textureDotRadiusRatio = 0.25;
        const textureSpacingRatio = 1.2;
        const iterations = 12;
        let stripesCount = 63; // 21
        const getSize = () => ({
            width: container.clientWidth,
            height: container.clientHeight,
        });
        const clamp = (min, value, max) => {
            return Math.max(min, Math.min(max, value));
        };
        const getSegmentLength = (height) => {
            return clamp(segmentLengthMin, height * (segmentLengthPercent / 100), segmentLengthMax);
        };
        const getSpacing = (width) => {
            return width / (stripesCount + 1);
        };
        const getHorizontalBounds = (width) => {
            if (!this.el.video || !this.el.video.firstElementChild || !this.el.container)
                return;
            const videoPercentWidth = (this.el.video.firstElementChild.clientWidth / this.el.container.clientWidth) * 100;
            const sideOffsetPercent = ((100 - videoPercentWidth) / 2) * 0.9;
            // const leftOffset = width * (leftOffsetPercent / 100)
            // const rightOffset = width * (rightOffsetPercent / 100)
            const leftOffset = width * (sideOffsetPercent / 100);
            const rightOffset = width * (sideOffsetPercent / 100);
            return {
                leftOffset,
                rightOffset,
                availableWidth: Math.max(0, width - leftOffset - rightOffset),
            };
        };
        const getLineWidth = (width) => {
            return clamp(lineWidthMin, getSpacing(width) * lineToSpacingRatio, lineWidthMax);
        };
        const setStripesCount = () => {
            let count = 63;
            count = window.innerWidth < 1500 ? 50 : count;
            count = window.innerWidth < 1000 ? 42 : count;
            count = window.innerWidth < 800 ? 30 : count;
            count = window.innerWidth < 500 ? 21 : count;
            return count;
        };
        let segmentLength = getSegmentLength(getSize().height);
        let lineWidth = getLineWidth(getSize().width);
        const createStripes = () => {
            stripes.length = 0;
            stripesCount = setStripesCount();
            const { width, height } = getSize();
            const topOffset = height * (topOffsetPercent / 100);
            const bottomOffset = height * (bottomOffsetPercent / 100);
            const availableHeight = Math.max(0, height - topOffset - bottomOffset);
            const { leftOffset, availableWidth } = getHorizontalBounds(width);
            const spacing = getSpacing(availableWidth);
            for (let i = 0; i < stripesCount; i++) {
                const x = leftOffset + spacing * (i + 1);
                const stripeHeightVariationPercent = stripeHeightVariationMinPercent + Math.random() * (stripeHeightVariationMaxPercent - stripeHeightVariationMinPercent);
                const stripeHeight = availableHeight * (stripeHeightVariationPercent / 100);
                const pointsCount = Math.max(2, Math.round(stripeHeight / segmentLength) + 1);
                const stripe = [];
                for (let j = 0; j < pointsCount; j++) {
                    stripe.push({
                        x,
                        y: topOffset + j * segmentLength,
                        oldX: x,
                        oldY: topOffset + j * segmentLength,
                        pinned: j === 0,
                    });
                }
                stripes.push(stripe);
            }
        };
        const resize = () => {
            const { width, height } = getSize();
            const pixelRatio = window.devicePixelRatio || 1;
            const { availableWidth } = getHorizontalBounds(width);
            segmentLength = getSegmentLength(height);
            lineWidth = getLineWidth(availableWidth);
            canvas.width = width * pixelRatio;
            canvas.height = height * pixelRatio;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            createStripes();
        };
        const updatePoint = (point) => {
            if (point.pinned)
                return;
            const vx = (point.x - point.oldX) * damping;
            const vy = (point.y - point.oldY) * damping;
            point.oldX = point.x;
            point.oldY = point.y;
            point.x += vx;
            point.y += vy + gravity;
            if (!pointer.active)
                return;
            const dx = point.x - pointer.x;
            const dy = point.y - pointer.y;
            const distance = Math.hypot(dx, dy);
            const isMobile = window.matchMedia('(pointer: coarse)').matches;
            const mobileMultiplier = isMobile ? 0.5 : 1;
            const radius = (pointer.down ? 120 : 60) * mobileMultiplier;
            const strength = (pointer.down ? 15 : 12) * mobileMultiplier;
            if (distance > 0 && distance < radius) {
                const force = (1 - distance / radius) * strength;
                point.x += (dx / distance) * force;
                point.y += (dy / distance) * force;
            }
        };
        const solveConstraint = (a, b) => {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distance = Math.hypot(dx, dy) || 1;
            const difference = segmentLength - distance;
            const percent = difference / distance / 2;
            const offsetX = dx * percent;
            const offsetY = dy * percent;
            if (!a.pinned) {
                a.x -= offsetX;
                a.y -= offsetY;
            }
            if (!b.pinned) {
                b.x += offsetX;
                b.y += offsetY;
            }
        };
        const update = () => {
            for (const stripe of stripes) {
                for (const point of stripe) {
                    updatePoint(point);
                }
                for (let i = 0; i < iterations; i++) {
                    for (let j = 0; j < stripe.length - 1; j++) {
                        solveConstraint(stripe[j], stripe[j + 1]);
                    }
                }
            }
        };
        const drawStripeTexture = (stripe) => {
            const dotRadius = clamp(1, lineWidth * textureDotRadiusRatio, lineWidth / 2);
            const dotSpacing = Math.max(dotRadius * 2.5, lineWidth * textureSpacingRatio);
            const restStripeLength = (stripe.length - 1) * segmentLength;
            const bottomPadding = dotRadius;
            ctx.beginPath();
            for (let distance = 0; distance <= restStripeLength - bottomPadding; distance += dotSpacing) {
                const segmentIndex = Math.min(Math.floor(distance / segmentLength), stripe.length - 2);
                const segmentProgress = (distance - segmentIndex * segmentLength) / segmentLength;
                const a = stripe[segmentIndex];
                const b = stripe[segmentIndex + 1];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const x = a.x + dx * segmentProgress;
                const y = a.y + dy * segmentProgress;
                ctx.moveTo(x + dotRadius, y);
                ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
            }
            ctx.fill();
        };
        const drawTopStripe = () => {
            const firstStripe = stripes[0];
            const lastStripe = stripes[stripes.length - 1];
            if (!firstStripe || !lastStripe)
                return;
            const left = firstStripe[0].x - lineWidth / 2;
            const right = lastStripe[0].x + lineWidth / 2;
            ctx.fillRect(left, 0, right - left, lineWidth);
        };
        const draw = () => {
            const { width, height } = getSize();
            const stripeColor = '#fff'; // getCssVar(null, '--playground-body-color-text') || '#fff'
            ctx.clearRect(0, 0, width, height);
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = stripeColor;
            ctx.lineCap = 'square';
            ctx.fillStyle = stripeColor;
            for (const stripe of stripes) {
                ctx.beginPath();
                for (let i = 0; i < stripe.length; i++) {
                    const point = stripe[i];
                    if (i === 0) {
                        ctx.moveTo(point.x, point.y);
                    }
                    else {
                        ctx.lineTo(point.x, point.y);
                    }
                }
                ctx.stroke();
                ctx.save();
                ctx.fillStyle = '#000';
                ctx.globalCompositeOperation = 'destination-out';
                drawStripeTexture(stripe);
                ctx.restore();
            }
            ctx.fillStyle = stripeColor;
            drawTopStripe();
        };
        const tick = () => {
            update();
            draw();
            requestAnimationFrame(tick);
        };
        const setPointerFromClientPosition = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = clientX - rect.left;
            pointer.y = clientY - rect.top;
            pointer.active = true;
        };
        hitZone.addEventListener('pointermove', (event) => {
            if (!this.interactive)
                return;
            setPointerFromClientPosition(event.clientX, event.clientY);
        });
        hitZone.addEventListener('pointerdown', (event) => {
            if (!this.interactive)
                return;
            setPointerFromClientPosition(event.clientX, event.clientY);
            pointer.down = true;
            hitZone.setPointerCapture(event.pointerId);
            hitZone.classList.add('top-7-21-hit-zone-active');
        });
        hitZone.addEventListener('pointerup', (event) => {
            if (!this.interactive)
                return;
            pointer.down = false;
            hitZone.releasePointerCapture(event.pointerId);
            hitZone.classList.remove('top-7-21-hit-zone-active');
        });
        hitZone.addEventListener('pointercancel', () => {
            if (!this.interactive)
                return;
            pointer.down = false;
            pointer.active = false;
        });
        hitZone.addEventListener('pointerleave', () => {
            if (!this.interactive)
                return;
            if (pointer.down)
                return;
            pointer.active = false;
        });
        const resizeObserver = new ResizeObserver(() => {
            resize();
        });
        resizeObserver.observe(container);
        resize();
        tick();
        button?.addEventListener('pointerdown', (event) => {
            setPointerFromClientPosition(event.clientX, event.clientY);
            pointer.down = true;
            this.interactive = true;
            window.setTimeout(() => {
                pointer.down = false;
            }, 123);
            window.setTimeout(() => {
                pointer.active = false;
            }, 234);
            this.handleStartButton();
        });
    },
    handleVideo(callback) { return (function connectResponsiveStripesCodeVideoV1(callback, sampleDocument) {
  const frame = document.createElement('iframe')
  frame.title = '자체 코드 생성 미디어 샘플 · 원본 영상/노래 미복구'
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.style.border = '0'
  this.ytPlayer = {
    setVolume: (value) =>
      frame.contentWindow.postMessage(
        { channel: 'motion-lab-stripes-code-media-v1', kind: 'command', command: 'volume', value },
        '*',
      ),
    playVideo: () =>
      frame.contentWindow.postMessage(
        { channel: 'motion-lab-stripes-code-media-v1', kind: 'command', command: 'play' },
        '*',
      ),
  }
  addEventListener('message', (event) => {
    if (
      event.source !== frame.contentWindow ||
      event.origin !== 'null' ||
      event.data?.channel !== 'motion-lab-cc0-code-sample-v1' ||
      event.data?.kind !== 'playing' ||
      event.data.index !== 0 ||
      event.data.playing !== false ||
      this.ytPlayerReady
    )
      return
    this.ytPlayerReady = true
    callback()
  })
  frame.srcdoc = sampleDocument
  this.el.videoContainer.replaceWith(frame)
  this.el.videoContainer = frame
}).call(this,callback,"<!doctype html><html lang=\"ko\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#1e303b;color:#edf4f5;font:12px system-ui}body{display:flex;flex-direction:column;padding:6px;gap:4px}p{margin:0;font-size:clamp(6px,1.8vw,11px)}video{display:block;width:100%;flex:1;min-height:0;object-fit:contain;background:#1e303b}footer{display:flex;align-items:center;gap:8px}button{font:inherit;background:#eef5ef;color:#234451;border:0;border-radius:6px;padding:4px 8px}output{font-size:10px}</style><p>재제작 · 원본 영상 미복구 · 자체 코드 샘플 1</p><video muted playsinline controls></video><footer><button type=\"button\">샘플 준비 중</button><output></output></footer><script>(function installResponsiveCodeVideoSampleV1(settings) {\n  const video = document.querySelector('video'),\n    button = document.querySelector('button'),\n    status = document.querySelector('output'),\n    canvas = document.createElement('canvas')\n  canvas.width = 320\n  canvas.height = 180\n  const ctx = canvas.getContext('2d'),\n    stream = canvas.captureStream(0),\n    track = stream.getVideoTracks()[0]\n  video.muted = true\n  video.playsInline = true\n  video.srcObject = stream\n  let frame = 0,\n    phase = 0,\n    last = 0,\n    raf = 0,\n    initial = true\n  const palette = ['#86b9b0', '#dbb47d', '#98abd7', '#c49fbb', '#b5bd84', '#8ab9cf']\n  const draw = () => {\n    ctx.fillStyle = palette[settings.index % palette.length]\n    ctx.fillRect(0, 0, 320, 180)\n    ctx.fillStyle = '#f4e8ba'\n    ctx.beginPath()\n    ctx.arc(250, 42, 20, 0, Math.PI * 2)\n    ctx.fill()\n    ctx.fillStyle = '#355d68'\n    ctx.beginPath()\n    ctx.moveTo(0, 150)\n    for (let x = 0; x <= 320; x += 8) ctx.lineTo(x, 125 + 20 * Math.sin(x / 60 + phase))\n    ctx.lineTo(320, 180)\n    ctx.lineTo(0, 180)\n    ctx.fill()\n    ctx.fillStyle = '#f7f5e9'\n    ctx.beginPath()\n    ctx.arc(40 + ((phase * 35) % 240), 80, 12, 0, Math.PI * 2)\n    ctx.fill()\n    ctx.font = '14px system-ui'\n    ctx.fillText('CODE SAMPLE ' + (settings.index + 1), 12, 24)\n    track.requestFrame()\n    document.body.dataset.frames = String(++frame)\n    document.body.dataset.phase = phase.toFixed(3)\n  }\n  const render = (now) => {\n    if (video.paused || initial) return\n    phase += last ? Math.min(0.1, (now - last) / 1000) : 0\n    last = now\n    draw()\n    raf = requestAnimationFrame(render)\n  }\n  const notify = () => {\n    button.textContent = video.paused ? '샘플 재생' : '샘플 일시정지'\n    status.textContent = video.paused ? '코드 생성 샘플 · 정지' : '코드 생성 샘플 · 재생 중'\n    parent.postMessage(\n      {\n        channel: 'motion-lab-cc0-code-sample-v1',\n        kind: 'playing',\n        index: settings.index,\n        playing: !video.paused,\n      },\n      '*',\n    )\n  }\n  video.addEventListener('play', () => {\n    notify()\n    if (!initial) {\n      cancelAnimationFrame(raf)\n      last = 0\n      raf = requestAnimationFrame(render)\n    }\n  })\n  video.addEventListener('pause', () => {\n    cancelAnimationFrame(raf)\n    last = 0\n    notify()\n  })\n  video.addEventListener(\n    'loadeddata',\n    () => {\n      if (initial) {\n        initial = false\n        video.pause()\n        document.body.dataset.ready = 'true'\n        notify()\n      }\n    },\n    { once: true },\n  )\n  button.addEventListener('click', () => {\n    if (initial) return\n    if (video.paused)\n      video.play().catch((e) => {\n        status.textContent = e.name\n      })\n    else video.pause()\n  })\n  addEventListener('message', (e) => {\n    if (\n      e.source !== parent ||\n      e.origin !== 'null' ||\n      e.data?.channel !== 'motion-lab-cc0-code-sample-v1' ||\n      e.data?.kind !== 'selection'\n    )\n      return\n    if (!e.data.active) video.pause()\n  })\n  addEventListener(\n    'pagehide',\n    () => {\n      cancelAnimationFrame(raf)\n      stream.getTracks().forEach((t) => t.stop())\n    },\n    { once: true },\n  )\n  draw()\n  video.play().catch((e) => {\n    status.textContent = e.name\n  })\n})({\"index\":0});</script><script>(function installResponsiveStripesChildCommandsV1() {\n  addEventListener('message', (event) => {\n    if (\n      event.source !== parent ||\n      event.origin !== 'null' ||\n      event.data?.channel !== 'motion-lab-stripes-code-media-v1' ||\n      event.data?.kind !== 'command'\n    )\n      return\n    const video = document.querySelector('video')\n    if (event.data.command === 'play')\n      video.play().catch((e) => {\n        document.body.dataset.commandError = e.name\n      })\n    else if (event.data.command === 'volume' && Number.isFinite(event.data.value))\n      video.volume = Math.max(0, Math.min(1, event.data.value / 100))\n  })\n})();</script></html>"); },
    resizeContainer() {
        // Need this to reliably get the video height after it has loaded and is playing
        // and align it well with canvas stripes that go 100vw with side paddings
        const resize = () => {
            // const w = this.el.video.clientWidth
            const h = this.el.video?.clientHeight;
            gsap.set(this.el.container, { height: h });
        };
        resize();
        window.addEventListener('resize', resize);
    },
};
Component.init(); window.__motionWhiteStripesComponent=Component;
