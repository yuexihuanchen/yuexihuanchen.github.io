(function () {
    'use strict';

    var STORAGE_KEY = 'blog-snow-enabled';
    var reducedMotionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    function getInitialEnabled() {
        try {
            var stored = window.localStorage.getItem(STORAGE_KEY);
            if (stored === 'true') return true;
            if (stored === 'false') return false;
        } catch (e) {
            // Ignore storage errors
        }
        return !(reducedMotionQuery && reducedMotionQuery.matches);
    }

    var toggleBtn = document.getElementById('snow-toggle');
    var toggleLabel = toggleBtn ? toggleBtn.querySelector('.snow-toggle-label') : null;

    var canvas = document.getElementById('snow-canvas');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'snow-canvas';
        canvas.className = 'snow-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
    }

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var flakes = [];
    var rafId = null;
    var running = false;
    var enabled = getInitialEnabled();
    var lastTime = 0;

    function targetCount() {
        return width < 680 ? 26 : 52;
    }

    function createFlake(scatterY) {
        // 3 parallax depth layers: 0 (far), 1 (mid), 2 (near)
        var layer = Math.floor(Math.random() * 3);
        var isCrystal = Math.random() < 0.25;
        var baseRadius = layer === 0 ? 1.4 : layer === 1 ? 2.3 : 3.2;
        var radius = baseRadius + Math.random() * (layer === 2 ? 1.0 : 0.7);
        return {
            x: Math.random() * width,
            y: scatterY ? Math.random() * height : -12 - Math.random() * 40,
            radius: isCrystal ? radius * 1.45 : radius,
            vy: (layer === 0 ? 22 : layer === 1 ? 36 : 52) + Math.random() * 14,
            driftAmp: (layer === 0 ? 10 : layer === 1 ? 18 : 26) + Math.random() * 10,
            driftFreq: 0.45 + Math.random() * 0.65,
            phase: Math.random() * Math.PI * 2,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.7,
            alpha: (layer === 0 ? 0.34 : layer === 1 ? 0.52 : 0.68) + Math.random() * 0.14,
            crystal: isCrystal
        };
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        var needed = targetCount();
        while (flakes.length < needed) {
            flakes.push(createFlake(true));
        }
        if (flakes.length > needed) {
            flakes.length = needed;
        }
    }

    function drawCrystal(x, y, r, rotation, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.strokeStyle = 'rgba(110, 148, 174, ' + (alpha * 0.9).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (var i = 0; i < 6; i++) {
            var angle = (i * Math.PI) / 3;
            var cos = Math.cos(angle);
            var sin = Math.sin(angle);
            ctx.moveTo(0, 0);
            ctx.lineTo(cos * r, sin * r);
            // Tiny side barbs for crisp crystalline silhouette
            var bx = cos * r * 0.62;
            var by = sin * r * 0.62;
            var bLen = r * 0.3;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(angle + 0.65) * bLen, by + Math.sin(angle + 0.65) * bLen);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(angle - 0.65) * bLen, by + Math.sin(angle - 0.65) * bLen);
        }
        ctx.stroke();

        // Crisp white center glints cleanly over dark hero art too
        ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(1, alpha + 0.15).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawOrb(x, y, r, alpha) {
        // Dual-tone: soft icy-blue halo reads on warm paper, bright white core pops over dark artwork
        var grad = ctx.createRadialGradient(x, y, 0, x, y, r * 1.45);
        grad.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(1, alpha + 0.2).toFixed(3) + ')');
        grad.addColorStop(0.55, 'rgba(128, 166, 192, ' + (alpha * 0.58).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(128, 166, 192, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
        ctx.fill();
    }

    function step(now) {
        if (!running) return;
        if (!lastTime) lastTime = now;
        var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        ctx.clearRect(0, 0, width, height);

        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.phase += f.driftFreq * dt;
            f.y += f.vy * dt;
            f.x += Math.sin(f.phase) * f.driftAmp * dt;
            f.rotation += f.rotSpeed * dt;

            if (f.y > height + 16) {
                flakes[i] = createFlake(false);
                f = flakes[i];
            } else if (f.x > width + 20) {
                f.x = -16;
            } else if (f.x < -20) {
                f.x = width + 16;
            }

            if (f.crystal) {
                drawCrystal(f.x, f.y, f.radius, f.rotation, f.alpha);
            } else {
                drawOrb(f.x, f.y, f.radius, f.alpha);
            }
        }

        rafId = window.requestAnimationFrame(step);
    }

    function updateToggleUI() {
        if (!toggleBtn) return;
        toggleBtn.setAttribute('aria-pressed', String(enabled));
        toggleBtn.classList.toggle('is-active', enabled);
        if (toggleLabel) {
            toggleLabel.textContent = enabled ? '飘雪：开' : '飘雪：关';
        }
    }

    function start() {
        if (running || document.hidden || !enabled) return;
        running = true;
        lastTime = 0;
        canvas.style.display = 'block';
        rafId = window.requestAnimationFrame(step);
    }

    function stop(clear) {
        running = false;
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (clear) {
            ctx.clearRect(0, 0, width, height);
            canvas.style.display = 'none';
        }
    }

    resize();
    updateToggleUI();

    if (enabled && !document.hidden) {
        start();
    } else {
        stop(true);
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            stop(false);
        } else if (enabled) {
            start();
        }
    });

    if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
            enabled = !enabled;
            try {
                window.localStorage.setItem(STORAGE_KEY, String(enabled));
            } catch (e) {
                // Ignore storage errors
            }
            updateToggleUI();
            if (enabled) {
                start();
            } else {
                stop(true);
            }
        });
    }
})();
