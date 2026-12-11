/* Posting Sprint: journal lines fall toward the ledger; post each one to Debit
 * or Credit before it lands.
 *
 *   Debit:  asset or expense increases, liability/equity/revenue decreases
 *   Credit: the opposite
 *
 * Elements come from Resources/html/game.html, which AL loads with SetHtml
 * before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const TYPES = ['asset', 'expense', 'liability', 'equity', 'revenue'];
    const DEBIT_NORMAL = { asset: true, expense: true, liability: false, equity: false, revenue: false };
    const LIVES = 3;
    const MAX_STREAK = 5;
    const START_SPEED = 0.11;     // lane heights per second
    const MAX_SPEED = 0.42;
    const START_GAP = 2.2;        // seconds between new lines
    const MIN_GAP = 0.75;
    const LEAVE_TIME = 0.25;
    const FLAG = '__postingSprintListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };
    const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    /** The side a journal line belongs on. */
    function correctSide(type, increase) {
        return DEBIT_NORMAL[type] === increase ? 'debit' : 'credit';
    }

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        ui = {
            game: document.getElementById('game'),
            lane: document.getElementById('lane'),
            overlay: document.getElementById('overlay'),
            title: document.getElementById('overlay-title'),
            text: document.getElementById('overlay-text'),
            again: document.getElementById('play-again'),
            score: document.getElementById('score'),
            best: document.getElementById('best'),
            streak: document.getElementById('streak'),
            lives: document.getElementById('lives'),
            binDebit: document.getElementById('bin-debit'),
            binCredit: document.getElementById('bin-credit'),
            countDebit: document.getElementById('count-debit'),
            countCredit: document.getElementById('count-credit')
        };
        if (!ui.game) {
            console.warn('[PostingSprint] StartGame called before SetHtml loaded game.html');
            return;
        }
        ui.lane.querySelectorAll('.entry').forEach(el => el.remove());
        state = {
            status: 'waiting',
            best: (settings && settings.bestScore) || 0,
            score: 0,
            correct: 0,
            streak: 1,
            lives: LIVES,
            posted: { debit: 0, credit: 0 },
            entries: [],             // falling lines, oldest first
            spawnIn: 0.2,
            nextId: 1
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        ui.binDebit.onclick = () => post('debit');
        ui.binCredit.onclick = () => post('credit');
        updateHud();
        showOverlay(caption('title'), caption('intro') + ' ' + caption('clickToPlay'), false);
    }

    function run() {
        if (!state || state.status === 'running' || state.status === 'over') return;
        state.status = 'running';
        hideOverlay();
        ui.game.focus();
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
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.correct), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, correct: state.correct }], false);
    }

    function stopLoop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    }

    /* ---- Loop ------------------------------------------------------------ */

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        update(dt);
        if (state.status === 'running') {
            render();
            frame = requestAnimationFrame(tick);
        }
    }

    function speed() {
        return Math.min(MAX_SPEED, START_SPEED + state.correct * 0.006);
    }

    function update(dt) {
        state.spawnIn -= dt;
        if (state.spawnIn <= 0) {
            spawn();
            state.spawnIn = Math.max(MIN_GAP, START_GAP - state.correct * 0.04);
        }
        const v = speed();
        for (let i = state.entries.length - 1; i >= 0; i--) {
            const entry = state.entries[i];
            if (entry.leaving) {
                entry.leaving -= dt;
                if (entry.leaving <= 0) {
                    entry.el.remove();
                    state.entries.splice(i, 1);
                }
                continue;
            }
            entry.y += v * dt;
            if (entry.y >= 1) {                    // landed in the ledger unposted
                miss(entry);
            }
        }
        if (state.lives <= 0) end();
    }

    /* ---- Rules ----------------------------------------------------------- */

    function spawn() {
        const type = TYPES[Math.floor(Math.random() * TYPES.length)];
        const increase = Math.random() < 0.6;
        const amount = (1 + Math.floor(Math.random() * 500)) * 10 * (Math.random() < 0.3 ? 10 : 1);
        const el = document.createElement('div');
        el.className = 'entry';
        const arrow = document.createElement('span');
        arrow.className = 'entry-arrow ' + (increase ? 'up' : 'down');
        arrow.textContent = increase ? '▲' : '▼';
        const name = document.createElement('span');
        name.className = 'entry-type';
        name.textContent = caption(type);
        const detail = document.createElement('span');
        detail.className = 'entry-detail';
        detail.textContent = caption(increase ? 'increase' : 'decrease', money.format(amount));
        el.appendChild(arrow);
        el.appendChild(name);
        el.appendChild(detail);
        ui.lane.appendChild(el);
        state.entries.push({ id: state.nextId++, type: type, increase: increase, y: 0, el: el, leaving: 0 });
    }

    /** The oldest line still falling: the one a key press posts. */
    function activeEntry() {
        return state.entries.find(e => !e.leaving) || null;
    }

    function post(side) {
        if (!state || state.status !== 'running') return;
        const entry = activeEntry();
        if (!entry) return;
        if (correctSide(entry.type, entry.increase) === side) {
            state.score += 10 * state.streak;
            state.streak = Math.min(MAX_STREAK, state.streak + 1);
            state.correct += 1;
            state.posted[side] += 1;
            entry.el.style.transform = 'translateX(' + (side === 'debit' ? '-' : '') + '160px)';
            hit(side === 'debit' ? ui.binDebit : ui.binCredit);
        } else {
            entry.el.classList.add('wrong');
            loseLife();
        }
        entry.leaving = LEAVE_TIME;
        entry.el.classList.add('leaving');
        updateHud();
    }

    function miss(entry) {
        entry.leaving = LEAVE_TIME;
        entry.el.classList.add('wrong', 'leaving');
        loseLife();
        updateHud();
    }

    function loseLife() {
        state.lives -= 1;
        state.streak = 1;
        ui.lane.classList.remove('flash');
        void ui.lane.offsetWidth;          // restart the flash animation
        ui.lane.classList.add('flash');
    }

    function hit(bin) {
        bin.classList.add('hit');
        setTimeout(() => bin.classList.remove('hit'), 150);
    }

    /* ---- Screen ---------------------------------------------------------- */

    function render() {
        const laneHeight = ui.lane.clientHeight;
        const active = activeEntry();
        state.entries.forEach(entry => {
            const top = entry.y * Math.max(0, laneHeight - entry.el.offsetHeight - 4);
            entry.el.style.top = top.toFixed(1) + 'px';
            entry.el.classList.toggle('active', entry === active);
        });
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.streak.textContent = 'x' + state.streak;
        ui.lives.textContent = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(LIVES - Math.max(0, state.lives));
        ui.countDebit.textContent = state.posted.debit;
        ui.countCredit.textContent = state.posted.credit;
    }

    function showOverlay(title, text, showAgain) {
        ui.title.textContent = title;
        ui.text.textContent = text;
        ui.again.hidden = !showAgain;
        ui.overlay.hidden = false;
    }

    function hideOverlay() {
        ui.overlay.hidden = true;
    }

    /* ---- Input ----------------------------------------------------------- */

    function onOverlayClick(e) {
        if (e.target.closest('[data-message]')) return;
        if (state.status === 'waiting') run();
        else if (state.status === 'paused') resume();
    }

    function onKeyDown(e) {
        if (!state || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        const side = { ArrowLeft: 'debit', KeyA: 'debit', ArrowRight: 'credit', KeyD: 'credit' }[e.code];
        if (side) {
            e.preventDefault();
            if (state.status === 'waiting' || state.status === 'paused') run();
            else post(side);
        } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space') {
            e.preventDefault();                 // keep the add-in from scrolling
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            if (state.status === 'running') pause(); else resume();
        } else if (e.key === 'Escape' && state.status === 'running') {
            e.preventDefault();
            pause();
        }
    }

    function bindOnce() {
        if (window[FLAG]) return;
        window[FLAG] = true;
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('blur', pause);
        document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    }

    return { start, pause, resume, correctSide };
})();

window.StartGame = settings => window.Game.start(settings);
window.PauseGame = () => window.Game.pause();
window.ResumeGame = () => window.Game.resume();
