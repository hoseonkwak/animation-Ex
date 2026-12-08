const imagesList = ["https://images.unsplash.com/photo-1685092641299-c14f07a47da3?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1684187998021-887041ad6071?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1685092667793-64a624ba22b6?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1702983973896-6b55dd6c0888?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1685092586703-1577ced3d940?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1695755665941-60b1bb384883?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1723734135177-6cd5da657ae7?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1645887365982-2cd4de013b9a?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1645887125091-8d4e8a2fda21?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1652649967226-983133138916?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1652649905950-ba0bbf95e5a6?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1652649820803-3dbee11b47c5?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1648760694109-3e1420b65d22?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1702249179202-581191b81781?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1701813472867-5d3cb3982741?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1702249454517-e952c7388a57?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1638126090686-45440e50244e?auto=format&fit=crop&w=800&q=80"];
const TOTAL_IMAGES = imagesList.length;
console.log('"Stacked Card Scroll Effect" by &Toc on codepen - https://codepen.io/ol-ivier');
const FADE_IN_SPEED = 2;
const EXIT_DURATION = 1.5;
const EXIT_FADE_START = 0.85;
const EXIT_OFFSET = 1;
const EXIT_TAIL = EXIT_OFFSET + EXIT_DURATION;
const TOTAL_STEPS = TOTAL_IMAGES + EXIT_TAIL;
const stage = document.getElementById('stage');
const btnTop = document.getElementById('btn-top');
const unsplashCta = document.getElementById('unsplash-cta');
const scrollHint = document.getElementById('scrollHint');
const heroTitle = document.getElementById('heroTitle');
let targetScroll = 0;
let currentScroll = 0;
const lerpFactor = 0.07;
const LAST_INDEX = TOTAL_IMAGES - 1;
const CTA_TRIGGER_STEP = LAST_INDEX + EXIT_TAIL;
const cardPathConfigs = imagesList.map((_, i) => ({
    pathSide: (i % 2 === 0 ? 1 : -1),
    curveX: 45 + (i % 3) * 15,
    rotation: ((i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 3))
}));
const cardElements = [];
imagesList.forEach((src, idx) => {
    const card = document.createElement('div');
    card.className = 'card-item';
    card.style.zIndex = idx + 1;
    const img = document.createElement('img');
    img.src = src;
    img.alt = `Photo ${idx + 1}`;
    img.loading = "eager";
    img.onerror = () => {
        img.src = `https://placehold.co/600x800/e2e8f0/475569?text=Photo+${idx + 1}`
    };
    card.appendChild(img);
    stage.appendChild(card);
    cardElements.push(card)
});

function lerp(start, end, factor) {
    return start + (end - start) * factor
}

function render() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const rawProgress = Math.max(0, Math.min(1, currentScroll / maxScroll));
    const globalStep = rawProgress * TOTAL_STEPS;
    cardElements.forEach((card, i) => {
        const entryProgress = Math.max(0, Math.min(1, (globalStep - i) * FADE_IN_SPEED));
        const exitStartStep = i + EXIT_OFFSET;
        const exitProgress = Math.max(0, Math.min(1, (globalStep - exitStartStep) / EXIT_DURATION));
        let scale = 1;
        let translateY = 0;
        let translateX = 0;
        let rotate = 0;
        let opacity = 1;
        if (entryProgress < 1) {
            translateY = 0;
            opacity = entryProgress
        } else {
            if (exitProgress > 0) {
                const config = cardPathConfigs[i];
                scale = 1 - Math.pow(exitProgress, 0.8) * 0.78;
                translateY = -Math.pow(exitProgress, 0.85) * 58;
                const sinCurve = Math.sin(exitProgress * Math.PI * 1.2);
                translateX = sinCurve * config.curveX * config.pathSide;
                rotate = sinCurve * config.rotation;
                if (exitProgress > EXIT_FADE_START) {
                    opacity = 1 - (exitProgress - EXIT_FADE_START) / (1 - EXIT_FADE_START)
                } else {
                    opacity = 1
                }
            }
        }
        if (opacity > 0.001) {
            card.style.visibility = 'visible'
        } else {
            card.style.visibility = 'hidden'
        }
        card.style.opacity = opacity;
        card.style.transform = `translate3d(${translateX}px, ${translateY}vh, 0) scale(${scale}) rotate(${rotate}deg)`
    });
    if (currentScroll > 200) {
        btnTop.classList.add('visible')
    } else {
        btnTop.classList.remove('visible')
    }
    const ctaVisible = globalStep >= CTA_TRIGGER_STEP - 0.15;
    if (ctaVisible) {
        unsplashCta.classList.add('visible')
    } else {
        unsplashCta.classList.remove('visible')
    }
    if (currentScroll > 30) {
        scrollHint.classList.add('hidden')
    } else {
        scrollHint.classList.remove('hidden')
    }
    if (globalStep > 0.05) {
        heroTitle.classList.add('hidden')
    } else {
        heroTitle.classList.remove('hidden')
    }
}

function animate() {
    targetScroll = window.scrollY;
    currentScroll = lerp(currentScroll, targetScroll, lerpFactor);
    if (Math.abs(targetScroll - currentScroll) < 0.01) {
        currentScroll = targetScroll
    }
    render();
    requestAnimationFrame(animate)
}
window.onload = () => {
    currentScroll = window.scrollY;
    targetScroll = window.scrollY;
    animate()
};
window.addEventListener('resize', render)