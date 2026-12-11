/* Apply Entries: a customer payment arrives; apply open invoices that add up
 * to exactly the payment amount before time runs out.
 *
 * Elements come from Resources/html/apply-entries.html, which AL loads with
 * SetHtml before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const LIVES = 3;
    const REVEAL_TIME = 1.6;
    const MAX_ENTRIES = 10;       // keys 1-9 and 0
    const FLAG = '__applyEntriesListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };
    const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmt = cents => money.format(cents / 100);

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        ui = {};
        ['game', 'payment', 'time-fill', 'applied', 'remaining', 'remaining-box', 'entries', 'result',
            'overlay', 'overlay-title', 'overlay-text', 'play-again', 'score', 'best', 'round', 'lives']
            .forEach(id => { ui[id.replace(/-(\w)/g, (m, c) => c.toUpperCase())] = document.getElementById(id); });
        if (!ui.game) {
            console.warn('[ApplyEntries] StartGame called before SetHtml loaded the page');
            return;
        }
        state = {
            status: 'waiting',
            phase: 'idle',           // play | reveal
            best: (settings && settings.bestScore) || 0,
            score: 0,
            round: 0,
            applied: 0,
            lives: LIVES,
            payment: 0,
            entries: [],             // { cents, on, solution }
            timer: 0,
            timeMax: 1
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        ui.entries.onclick = onEntryClick;
        ui.entries.replaceChildren();
        ui.result.hidden = true;
        ui.payment.textContent = '';
        updateHud();
        showOverlay(caption('title'), caption('intro') + ' ' + caption('clickToPlay'), false);
    }

    function run() {
        if (!state || state.status === 'running' || state.status === 'over') return;
        state.status = 'running';
        hideOverlay();
        ui.game.focus();
        if (state.phase === 'idle') nextRound();
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
    }

    function pause() {
        if (!state || state.status !== 'running') return;
        state.status = 'paused';
        stopLoop();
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
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.applied), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, applied: state.applied }], false);
    }

    function stopLoop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    }

    /* ---- Loop: the round clock ------------------------------------------- */

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        update(dt);
        if (state.status === 'running') frame = requestAnimationFrame(tick);
    }

    function update(dt) {
        state.timer -= dt;
        if (state.phase === 'play') {
            const share = Math.max(0, state.timer / state.timeMax);
            ui.timeFill.style.width = (share * 100).toFixed(1) + '%';
            ui.timeFill.classList.toggle('low', share < 0.25);
            if (state.timer <= 0) timeUp();
        } else if (state.phase === 'reveal' && state.timer <= 0) {
            if (state.lives <= 0) end(); else nextRound();
        }
    }

    /* ---- Rules ----------------------------------------------------------- */

    function nextRound() {
        state.round += 1;
        const r = state.round;
        const count = Math.min(MAX_ENTRIES, 4 + r);
        const pick = Math.min(4, 2 + Math.floor((r - 1) / 3));
        const step = r < 4 ? 1000 : r < 8 ? 500 : 10;            // whole tens, then fives, then cents
        const cents = new Set();
        while (cents.size < count) {
            cents.add((Math.floor(Math.random() * (250000 / step)) + Math.ceil(2000 / step)) * step);
        }
        const amounts = Array.from(cents);
        const solution = new Set();
        while (solution.size < pick) solution.add(Math.floor(Math.random() * count));
        state.entries = amounts.map((c, i) => ({ cents: c, on: false, solution: solution.has(i) }));
        state.payment = state.entries.filter(e => e.solution).reduce((sum, e) => sum + e.cents, 0);
        state.timeMax = state.timer = Math.max(14, 36 - r * 1.5);
        state.phase = 'play';
        ui.result.hidden = true;
        ui.payment.textContent = fmt(state.payment);
        buildEntries();
        updateTotals();
        updateHud();
    }

    function toggle(index) {
        if (state.status !== 'running' || state.phase !== 'play') return;
        const entry = state.entries[index];
        if (!entry) return;
        entry.on = !entry.on;
        refreshEntries();
        updateTotals();
        if (appliedSum() === state.payment) balanced();       // any exact combination counts
    }

    function clearAll() {
        if (state.phase !== 'play') return;
        state.entries.forEach(e => { e.on = false; });
        refreshEntries();
        updateTotals();
    }

    function appliedSum() {
        return state.entries.filter(e => e.on).reduce((sum, e) => sum + e.cents, 0);
    }

    function balanced() {
        const points = 50 + Math.ceil(state.timer) * 5 + state.round * 10;
        state.score += points;
        state.applied += 1;
        state.phase = 'reveal';
        state.timer = REVEAL_TIME * 0.6;
        showResult(caption('balanced', points), false);
        updateHud();
    }

    function timeUp() {
        state.lives -= 1;
        state.phase = 'reveal';
        state.timer = REVEAL_TIME;
        state.entries.forEach(e => { e.on = false; });
        refreshEntries(true);
        updateTotals();
        showResult(caption('timeUp'), true);
        updateHud();
    }

    /* ---- Screen ---------------------------------------------------------- */

    function buildEntries() {
        const list = document.createDocumentFragment();
        state.entries.forEach((entry, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'entry';
            button.dataset.index = i;
            button.tabIndex = -1;
            const key = document.createElement('span');
            key.className = 'entry-key';
            key.textContent = String((i + 1) % 10);           // the key that toggles it
            const amount = document.createElement('span');
            amount.className = 'entry-amount';
            amount.textContent = fmt(entry.cents);
            button.appendChild(key);
            button.appendChild(amount);
            list.appendChild(button);
        });
        ui.entries.replaceChildren(list);
    }

    function refreshEntries(showSolution) {
        Array.from(ui.entries.children).forEach((el, i) => {
            el.classList.toggle('applied', state.entries[i].on);
            el.classList.toggle('solution', !!showSolution && state.entries[i].solution);
        });
    }

    function updateTotals() {
        const sum = appliedSum();
        const remaining = state.payment - sum;
        ui.applied.textContent = fmt(sum);
        ui.remaining.textContent = fmt(remaining);
        ui.remainingBox.classList.toggle('over', remaining < 0);
        ui.remainingBox.classList.toggle('done', remaining === 0 && sum > 0);
    }

    function showResult(text, bad) {
        ui.result.textContent = text;
        ui.result.classList.toggle('bad', bad);
        ui.result.hidden = false;
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.round.textContent = Math.max(1, state.round);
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

    function onEntryClick(e) {
        const el = e.target.closest('.entry');
        if (!el || !state) return;
        ui.game.focus();
        toggle(Number(el.dataset.index));
    }

    function onKeyDown(e) {
        if (!state || e.altKey || e.ctrlKey || e.metaKey) return;
        const digit = /^(Digit|Numpad)([0-9])$/.exec(e.code);
        if (digit) {
            e.preventDefault();
            const n = Number(digit[2]);
            toggle(n === 0 ? 9 : n - 1);
        } else if (e.code === 'Backspace') {
            e.preventDefault();
            clearAll();
        } else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
            e.preventDefault();
            if (state.status === 'waiting' || state.status === 'paused') run();
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            if (state.status === 'running') pause(); else resume();
        } else if (e.key === 'Escape' && state.status === 'running') {
            e.preventDefault();
            pause();
        } else if (e.code.indexOf('Arrow') === 0) {
            e.preventDefault();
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
