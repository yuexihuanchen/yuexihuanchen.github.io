(function () {
    'use strict';

    // 1. Copy helper with clipboard API and textarea fallback
    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-9999px';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            try {
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                ok ? resolve() : reject(new Error('execCommand copy failed'));
            } catch (err) {
                document.body.removeChild(ta);
                reject(err);
            }
        });
    }

    // 2. Attach language label and copy button to code blocks
    //    For Hexo highlight.js tables, read ONLY .code pre so gutter line numbers are never copied.
    function extractCode(block) {
        var codeCellPre = block.querySelector('.code pre');
        if (codeCellPre) {
            return codeCellPre.innerText.replace(/\n$/, '');
        }
        var codeEl = block.querySelector('code');
        if (codeEl) {
            return codeEl.innerText.replace(/\n$/, '');
        }
        return block.innerText.replace(/\n$/, '');
    }

    function detectLanguage(block) {
        if (block.tagName === 'FIGURE') {
            var classes = Array.prototype.slice.call(block.classList);
            var lang = classes.find(function (c) {
                return c !== 'highlight' && c !== 'plain';
            });
            return lang ? lang.toUpperCase() : '';
        }
        var codeEl = block.querySelector('code[class*="language-"]');
        if (codeEl) {
            var m = codeEl.className.match(/language-([a-zA-Z0-9_+-]+)/);
            return m ? m[1].toUpperCase() : '';
        }
        return '';
    }

    function initCodeCopyButtons() {
        var blocks = document.querySelectorAll('.post-content figure.highlight, .post-content > pre');
        blocks.forEach(function (block) {
            if (block.dataset.copyEnhanced === 'true') return;
            block.dataset.copyEnhanced = 'true';

            var toolbar = document.createElement('div');
            toolbar.className = 'code-toolbar';

            var lang = detectLanguage(block);
            if (lang) {
                var langBadge = document.createElement('span');
                langBadge.className = 'code-lang';
                langBadge.textContent = lang;
                toolbar.appendChild(langBadge);
            }

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'code-copy-btn';
            btn.textContent = '复制';
            btn.setAttribute('aria-label', '复制代码');

            var resetTimer = null;
            btn.addEventListener('click', function () {
                var text = extractCode(block);
                copyText(text).then(function () {
                    btn.textContent = '已复制 ✓';
                    btn.classList.add('is-copied');
                    clearTimeout(resetTimer);
                    resetTimer = setTimeout(function () {
                        btn.textContent = '复制';
                        btn.classList.remove('is-copied');
                    }, 1800);
                }).catch(function () {
                    btn.textContent = '复制失败';
                    clearTimeout(resetTimer);
                    resetTimer = setTimeout(function () {
                        btn.textContent = '复制';
                    }, 1800);
                });
            });

            toolbar.appendChild(btn);
            block.insertBefore(toolbar, block.firstChild);
        });
    }

    // 3. Subtle top reading progress bar
    function initReadingProgress() {
        var post = document.querySelector('.post-container');
        if (!post) return;

        var bar = document.createElement('div');
        bar.className = 'reading-progress';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);

        var ticking = false;
        function update() {
            ticking = false;
            var rect = post.getBoundingClientRect();
            var docTop = rect.top + window.scrollY;
            var total = Math.max(1, post.offsetHeight - window.innerHeight * 0.6);
            var passed = Math.min(total, Math.max(0, window.scrollY - docTop + 80));
            var ratio = passed / total;
            bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        }

        window.addEventListener('scroll', function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        }, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        update();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            initCodeCopyButtons();
            initReadingProgress();
        });
    } else {
        initCodeCopyButtons();
        initReadingProgress();
    }
})();
