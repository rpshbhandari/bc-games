/* Cycle Count: a bin opens for a moment; count what you saw and type it in.
 * Bins get fuller and shorter; later rounds ask for one kind of item only.
 *
 * Elements come from Resources/html/cycle-count.html, which AL loads with
 * SetHtml before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const LIVES = 3;
    const ANSWER_TIME = 7;        // seconds to type a count
    const REVEAL_TIME = 1.3;      // result shown before the next bin
    const MAX_DIGITS = 2;
    const FLAG = '__cycleCountListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        ui = {};
        ['game', 'bin', 'prompt-text', 'prompt-chip', 'answer', 'answer-box', 'answer-fill', 'result',
            'overlay', 'overlay-title', 'overlay-text', 'play-again', 'score', 'best', 'counted', 'lives']
            .forEach(id => { ui[id.replace(/-(\w)/g, (m, c) => c.toUpperCase())] = document.getElementById(id); });
        if (!ui.game) {
            console.warn('[CycleCount] StartGame called before SetHtml loaded the page');
            return;
        }
        state = {
            status: 'waiting',       // waiting | running | paused | over
            phase: 'idle',           // show | answer | reveal
            best: (settings && settings.bestScore) || 0,
            score: 0,
            counted: 0,
            lives: LIVES,
            timer: 0,
            items: [],
            target: -1,              // item type to count, -1 = all
            answer: 0,
            typed: ''
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        ui.bin.replaceChildren();
        ui.bin.classList.remove('closed');
        ui.answer.hidden = true;
        ui.result.hidden = true;
        ui.promptText.textContent = '';
        ui.promptChip.hidden = true;
        updateHud();
        showOverlay(caption('title'), caption('intro') + ' ' + caption('clickToPlay'), false);
    }

    function run() {
        if (!state || state.status === 'running' || state.status === 'over') return;
        const resumingShow = state.status === 'paused' && state.phase === 'show';
        state.status = 'running';
        hideOverlay();
        ui.game.focus();
        if (state.phase === 'idle' || resumingShow) nextBin(); // a paused peek is never resumed: new bin
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
    }

    function pause() {
        if (!state || state.status !== 'running') return;
        state.status = 'paused';
        stopLoop();
        if (state.phase === 'show') closeBin();          // no free looks while paused
        showOverlay(caption('paused'), caption('clickToPlay'), false);
    }

    function resume() {
        if (state && state.status === 'paused') run();
    }

    function end() {
        state.status = 'over';
        stopLoop();
        state.best = Math.max(state.best, state.score);
        updateHud();
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.counted), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, counted: state.counted }], false);
    }

    function stopLoop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    }

    /* ---- Loop: phase timers --------------------------------------------- */

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        update(dt);
        if (state.status === 'running') frame = requestAnimationFrame(tick);
    }

    function update(dt) {
        state.timer -= dt;
        if (state.phase === 'show' && state.timer <= 0) {
            closeBin();
            state.phase = 'answer';
            state.timer = ANSWER_TIME;
            state.typed = '';
            ui.answer.hidden = false;
            ui.promptText.textContent = caption('howMany');
            renderAnswer();
        } else if (state.phase === 'answer') {
            ui.answerFill.style.width = Math.max(0, state.timer / ANSWER_TIME * 100).toFixed(1) + '%';
            if (state.timer <= 0) submit();
        } else if (state.phase === 'reveal' && state.timer <= 0) {
            if (state.lives <= 0) end(); else nextBin();
        }
    }

    /* ---- Rules ----------------------------------------------------------- */

    /** Difficulty grows with every bin counted right. */
    function nextBin() {
        const level = state.counted;
        const total = Math.min(24, 3 + Math.floor(level / 2) + Math.floor(Math.random() * (3 + level / 2)));
        const mixed = level >= 5 && Math.random() < 0.6;
        const types = mixed ? 2 + (level >= 10 ? 1 : 0) : 1;
        const items = placeItems(total, types);
        state.target = mixed ? items[Math.floor(Math.random() * items.length)].type : -1;
        state.answer = state.target < 0 ? items.length : items.filter(i => i.type === state.target).length;
        state.items = items;
        state.phase = 'show';
        state.timer = Math.max(0.8, 2.2 - level * 0.08);
        ui.result.hidden = true;
        ui.answer.hidden = true;
        ui.promptText.textContent = state.target < 0 ? caption('countAll') : caption('countOnly');
        ui.promptChip.hidden = state.target < 0;
        ui.promptChip.className = 'chip t' + Math.max(0, state.target);
        openBin();
    }

    /** Random, non-overlapping positions in percent of the bin. */
    function placeItems(count, types) {
        const items = [];
        for (let n = 0; n < count; n++) {
            let x = 0, y = 0;
            for (let attempt = 0; attempt < 40; attempt++) {
                x = 8 + Math.random() * 84;
                y = 10 + Math.random() * 80;
                if (items.every(i => Math.hypot(i.x - x, i.y - y) > 11)) break;
            }
            items.push({ x: x, y: y, type: n < types ? n : Math.floor(Math.random() * types) });
        }
        return items;
    }

    function submit() {
        if (state.phase !== 'answer') return;
        const guess = state.typed === '' ? -1 : Number(state.typed);
        ui.answer.hidden = true;
        if (guess === state.answer) {
            const points = 10 + state.answer * 2 + Math.ceil(state.timer) * 2;
            state.score += points;
            state.counted += 1;
            showResult(caption('correct', points), false);
        } else {
            state.lives -= 1;
            openBin();                                      // let them see what they missed
            showResult(caption('wrong', state.answer), true);
        }
        state.phase = 'reveal';
        state.timer = REVEAL_TIME;
        updateHud();
    }

    /* ---- Screen ---------------------------------------------------------- */

    function openBin() {
        const items = document.createDocumentFragment();
        state.items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'item t' + item.type;
            el.style.left = item.x.toFixed(1) + '%';
            el.style.top = item.y.toFixed(1) + '%';
            items.appendChild(el);
        });
        ui.bin.classList.remove('closed');
        ui.bin.replaceChildren(items);
    }

    function closeBin() {
        ui.bin.replaceChildren();
        ui.bin.classList.add('closed');
    }

    function renderAnswer() {
        ui.answerBox.textContent = state.typed === '' ? '?' : state.typed;
    }

    function showResult(text, bad) {
        ui.result.textContent = text;
        ui.result.classList.toggle('bad', bad);
        ui.result.hidden = false;
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.counted.textContent = state.counted;
        ui.lives.textContent = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(LIVES - Math.max(0, state.lives));
    }

    function showOverlay(title, text, showAgain) {
        ui.overlayTitle.textContent = title;
        ui.overlayText.textContent = text;
        ui.playAgain.hidden = !showAgain;
        ui.overlay.hidden = false;
    }

    function hideOverlay() {
        ui.overlay.hidden = true;
    }

    /* ---- Input ----------------------------------------------------------- */

    function onOverlayClick(e) {
        if (e.target.closest('[data-message]')) return;
        if (state.status === 'waiting' || state.status === 'paused') run();
    }

    function onKeyDown(e) {
        if (!state || e.altKey || e.ctrlKey || e.metaKey) return;
        const digit = /^(Digit|Numpad)([0-9])$/.exec(e.code);
        if (digit) {
            e.preventDefault();
            if (state.status === 'running' && state.phase === 'answer' && state.typed.length < MAX_DIGITS) {
                state.typed = (state.typed + digit[2]).replace(/^0+(?=\d)/, '');
                renderAnswer();
            }
        } else if (e.code === 'Backspace') {
            e.preventDefault();
            if (state.phase === 'answer') { state.typed = state.typed.slice(0, -1); renderAnswer(); }
        } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            e.preventDefault();
            if (state.status === 'waiting' || state.status === 'paused') run();
            else if (state.status === 'running' && state.typed !== '') submit();
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            if (state.status === 'running') pause(); else resume();
        } else if (e.key === 'Escape' && state.status === 'running') {
            e.preventDefault();
            pause();
        } else if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) {
            e.preventDefault();                 // keep the add-in from scrolling
        }
    }

    function bindOnce() {
        if (window[FLAG]) return;
        window[FLAG] = true;
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('blur', pause);
        document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    }

    return { start, pause, resume };
})();

window.StartGame = settings => window.Game.start(settings);
window.PauseGame = () => window.Game.pause();
window.ResumeGame = () => window.Game.resume();
