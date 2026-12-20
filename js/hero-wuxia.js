(function () {
    'use strict';

    var container = document.getElementById('hero-wuxia');
    if (!container) return;

    var stage = container.querySelector('.hero-wuxia-stage');
    var canvas = container.querySelector('.hero-wuxia-canvas');
    var toggleBtn = container.querySelector('.hero-wuxia-toggle');
    var ctx = canvas ? canvas.getContext('2d') : null;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var paused = reducedMotion;
    var inView = true;
    var rafId = null;
    var lastTime = 0;
    var gustBoost = 0;
    var flashTimer = null;

    // Mouse-follow 3D micro-parallax state
    var targetX = 0;
    var targetY = 0;
    var currentX = 0;
    var currentY = 0;

    // Wind-rain streaks & tumbling plum petals / ink-ash motes
    var width = 0;
    var height = 0;
    var dpr = 1;
    var streaks = [];
    var petals = [];
    var motes = [];

    function initParticles() {
        var isNarrow = width < 520;
        var streakCount = isNarrow ? 24 : 42;
        var petalCount = isNarrow ? 10 : 18;
        var moteCount = isNarrow ? 18 : 30;

        streaks = [];
        for (var i = 0; i < streakCount; i++) {
            streaks.push({
                x: Math.random() * (width + 200),
                y: Math.random() * height,
                len: 28 + Math.random() * 54,
                speed: 360 + Math.random() * 280,
                alpha: 0.10 + Math.random() * 0.18,
                thickness: 0.6 + Math.random() * 0.9
            });
        }

        petals = [];
        for (var j = 0; j < petalCount; j++) {
            petals.push({
                x: Math.random() * width,
                y: Math.random() * height,
                rx: 2.2 + Math.random() * 2.8,
                ry: 1.2 + Math.random() * 1.4,
                vx: -(75 + Math.random() * 95),
                vy: 18 + Math.random() * 34,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 4.2,
                swayPhase: Math.random() * Math.PI * 2,
                swayFreq: 1.6 + Math.random() * 2.0,
                alpha: 0.45 + Math.random() * 0.45
            });
        }

        motes = [];
        for (var k = 0; k < moteCount; k++) {
            var isDark = Math.random() < 0.35;
            motes.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: 0.8 + Math.random() * 1.8,
                vx: -(30 + Math.random() * 65),
                vy: -8 + Math.random() * 24,
                alpha: isDark ? (0.35 + Math.random() * 0.35) : (0.3 + Math.random() * 0.4),
                dark: isDark
            });
        }
    }

    function resize() {
        if (!canvas || !stage) return;
        var rect = stage.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        initParticles();
    }

    function drawFrame(now) {
        if (!ctx || paused || document.hidden || !inView) {
            rafId = null;
            return;
        }
        if (!lastTime) lastTime = now;
        var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // Smoothly damp gust boost after replay flash
        gustBoost = Math.max(0, gustBoost - dt * 1.8);
        var windMul = 1 + gustBoost * 1.65;

        // Smoothly lerp mouse parallax CSS variables
        currentX += (targetX - currentX) * Math.min(1, dt * 6);
        currentY += (targetY - currentY) * Math.min(1, dt * 6);
        container.style.setProperty('--px', currentX.toFixed(2) + 'px');
        container.style.setProperty('--py', currentY.toFixed(2) + 'px');

        ctx.clearRect(0, 0, width, height);

        // 1. Diagonal storm rain / gale streaks (sweeping right-to-left like the hair & sleeve)
        ctx.lineCap = 'round';
        for (var i = 0; i < streaks.length; i++) {
            var s = streaks[i];
            var dx = -s.speed * 0.88 * windMul * dt;
            var dy = s.speed * 0.36 * windMul * dt;
            s.x += dx;
            s.y += dy;

            if (s.x < -s.len - 40 || s.y > height + 40) {
                if (Math.random() < 0.65) {
                    s.x = width + 20 + Math.random() * 140;
                    s.y = Math.random() * height * 0.9 - 60;
                } else {
                    s.x = Math.random() * (width + 180);
                    s.y = -20 - Math.random() * 40;
                }
            }

            ctx.strokeStyle = 'rgba(226, 234, 240, ' + Math.min(0.45, s.alpha * (1 + gustBoost * 0.6)).toFixed(3) + ')';
            ctx.lineWidth = s.thickness;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x - s.len * 0.88, s.y + s.len * 0.36);
            ctx.stroke();
        }

        // 2. Wind-torn plum petals & pale flakes
        for (var j = 0; j < petals.length; j++) {
            var p = petals[j];
            p.swayPhase += p.swayFreq * dt;
            p.x += p.vx * windMul * dt;
            p.y += (p.vy + Math.sin(p.swayPhase) * 22) * dt;
            p.rot += p.rotSpeed * dt;

            if (p.x < -20 || p.y > height + 20) {
                if (Math.random() < 0.55) {
                    p.x = width + 10 + Math.random() * 40;
                    p.y = Math.random() * height * 0.85;
                } else {
                    p.x = Math.random() * (width + 60);
                    p.y = -12 - Math.random() * 20;
                }
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = 'rgba(244, 232, 232, ' + p.alpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 3. Swirling ink droplets & mountain mist ash motes
        for (var k = 0; k < motes.length; k++) {
            var m = motes[k];
            m.x += m.vx * windMul * dt;
            m.y += m.vy * dt;

            if (m.x < -12 || m.y < -12 || m.y > height + 12) {
                m.x = width + 8 + Math.random() * 30;
                m.y = Math.random() * height;
            }

            ctx.fillStyle = m.dark
                ? 'rgba(20, 22, 26, ' + m.alpha.toFixed(3) + ')'
                : 'rgba(235, 240, 244, ' + m.alpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }

        rafId = window.requestAnimationFrame(drawFrame);
    }

    function startLoop() {
        if (rafId !== null || paused || document.hidden || !inView || !ctx) return;
        lastTime = 0;
        rafId = window.requestAnimationFrame(drawFrame);
    }

    function stopLoop() {
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function setPaused(next) {
        paused = !!next;
        container.classList.toggle('is-paused', paused);
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-pressed', String(paused));
            toggleBtn.setAttribute('aria-label', paused ? '播放画面动效' : '暂停画面动效');
        }
        if (paused) {
            stopLoop();
            container.style.setProperty('--px', '0px');
            container.style.setProperty('--py', '0px');
        } else {
            startLoop();
        }
    }

    function replayImpact(e) {
        if (e && e.target && e.target.closest && e.target.closest('.hero-wuxia-toggle')) return;
        if (reducedMotion) return;
        gustBoost = 1.0;
        container.classList.remove('is-revealing', 'is-flashing');
        void container.offsetWidth;
        container.classList.add('is-revealing', 'is-flashing');
        clearTimeout(flashTimer);
        flashTimer = setTimeout(function () {
            container.classList.remove('is-flashing');
        }, 420);
        if (paused) {
            setPaused(false);
        }
    }

    // Pointer parallax
    container.addEventListener('pointermove', function (e) {
        if (paused || e.pointerType === 'touch') return;
        var rect = container.getBoundingClientRect();
        var nx = ((e.clientX - rect.left) / rect.width) - 0.5;
        var ny = ((e.clientY - rect.top) / rect.height) - 0.5;
        targetX = -nx * 10;
        targetY = -ny * 6;
    }, { passive: true });

    container.addEventListener('pointerleave', function () {
        targetX = 0;
        targetY = 0;
    });

    if (stage) {
        stage.addEventListener('click', replayImpact);
    }

    if (toggleBtn) {
        toggleBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            setPaused(!paused);
        });
    }

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            stopLoop();
        } else if (!paused && inView) {
            startLoop();
        }
    });

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            inView = entries[0] ? entries[0].isIntersecting : true;
            if (inView && !paused && !document.hidden) {
                startLoop();
            } else {
                stopLoop();
            }
        }, { threshold: 0.05 });
        io.observe(container);
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
    }, { passive: true });

    resize();
    setPaused(paused);
})();
