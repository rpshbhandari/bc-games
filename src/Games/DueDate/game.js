/* Due Date: invoices slide toward Today; press their row's key the moment
 * they reach the collection zone. A rhythm game for credit controllers.
 *
 * Elements come from Resources/html/due-date.html, which AL loads with SetHtml
 * before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const LANE_KEYS = [['KeyJ', 'Digit1', 'Numpad1'], ['KeyK', 'Digit2', 'Numpad2'], ['KeyL', 'Digit3', 'Numpad3']];
    const LANE_LABELS = ['J', 'K', 'L'];
    const DUE_X = 0.075;          // centre of the Today zone, in board widths
    const PERFECT = 0.03;         // distance from DUE_X for "on the day"
    const GOOD = 0.085;           // distance from DUE_X for "collected"
    const START_X = 1.08;
    const MAX_CASH = 100;
    const FLAG = '__dueDateListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };
    const money = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        ui = {};
        ['game', 'lanes', 'judgement', 'overlay', 'overlay-title', 'overlay-text', 'play-again',
            'score', 'best', 'streak', 'cash-fill']
            .forEach(id => { ui[id.replace(/-(\w)/g, (m, c) => c.toUpperCase())] = document.getElementById(id); });
        if (!ui.game) {
            console.warn('[DueDate] StartGame called before SetHtml loaded the page');
            return;
        }
        state = {
            status: 'waiting',
            best: (settings && settings.bestScore) || 0,
            score: 0,
            collected: 0,
            hits: 0,                  // consecutive hits, drives the multiplier
            cash: MAX_CASH,
            invoices: [],
            spawnIn: 0.6,
            laneFree: [0, 0, 0],      // time until a lane may get its next invoice
            judgementLeft: 0
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        buildLanes();
        ui.judgement.hidden = true;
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
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.collected), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, collected: state.collected }], false);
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
        return Math.min(0.6, 0.22 + state.collected * 0.004);     // board widths per second
    }

    function multiplier() {
        return 1 + Math.min(3, Math.floor(state.hits / 5));
    }

    function update(dt) {
        state.laneFree = state.laneFree.map(t => t - dt);
        state.spawnIn -= dt;
        if (state.spawnIn <= 0) {
            spawn();
            if (state.collected >= 20 && Math.random() < 0.2) spawn();   // two at once later on
            state.spawnIn = Math.max(0.38, 1.1 - state.collected * 0.01) * (0.7 + Math.random() * 0.6);
        }
        const v = speed();
        for (let i = state.invoices.length - 1; i >= 0; i--) {
            const inv = state.invoices[i];
            if (inv.doneLeft > 0) {
                inv.doneLeft -= dt;
                if (inv.doneLeft <= 0) {
                    inv.el.remove();
                    state.invoices.splice(i, 1);
                }
                continue;
            }
            inv.x -= v * dt;
            if (inv.x < DUE_X - GOOD) {                // slipped past Today unpaid
                finish(inv, 'missed');
                changeCash(-15);
                state.hits = 0;
                judge(caption('overdue'), 'bad');
            }
        }
        if (state.judgementLeft > 0) {
            state.judgementLeft -= dt;
            if (state.judgementLeft <= 0) ui.judgement.hidden = true;
        }
        updateHud();
        if (state.cash <= 0) end();
    }

    /* ---- Rules ----------------------------------------------------------- */

    function spawn() {
        const free = [0, 1, 2].filter(l => state.laneFree[l] <= 0);
        if (!free.length) return;
        const lane = free[Math.floor(Math.random() * free.length)];
        state.laneFree[lane] = 0.45;
        const el = document.createElement('div');
        el.className = 'invoice';
        el.textContent = money.format((1 + Math.floor(Math.random() * 99)) * 50);
        ui.laneEls[lane].appendChild(el);
        state.invoices.push({ lane: lane, x: START_X, el: el, doneLeft: 0 });
    }

    /** A key press on a lane: collect the nearest open invoice, if it is due. */
    function press(lane) {
        if (state.status !== 'running') return;
        flashKey(lane);
        let nearest = null;
        state.invoices.forEach(inv => {
            if (inv.lane === lane && !inv.doneLeft && (!nearest || inv.x < nearest.x)) nearest = inv;
        });
        const distance = nearest ? Math.abs(nearest.x - DUE_X) : Infinity;
        if (distance <= PERFECT) {
            collect(nearest, 'perfect', 30);
            changeCash(4);
            judge(caption('perfect'), '');
        } else if (distance <= GOOD) {
            collect(nearest, 'good', 15);
            changeCash(2);
            judge(caption('good'), 'good');
        } else {
            state.hits = 0;
            changeCash(-3);
            judge(caption('early'), 'bad');
        }
        updateHud();
    }

    function collect(inv, grade, points) {
        state.hits += 1;
        state.score += points * multiplier();
        state.collected += 1;
        finish(inv, grade);
    }

    function finish(inv, grade) {
        inv.el.classList.add(grade, 'done');
        inv.doneLeft = 0.2;
    }

    function changeCash(delta) {
        state.cash = Math.max(0, Math.min(MAX_CASH, state.cash + delta));
    }

    /* ---- Screen ---------------------------------------------------------- */

    function buildLanes() {
        const lanes = document.createDocumentFragment();
        ui.laneEls = [];
        LANE_LABELS.forEach(label => {
            const lane = document.createElement('div');
            lane.className = 'lane';
            const key = document.createElement('span');
            key.className = 'lane-key';
            key.textContent = label;              // a key name, not a caption
            lane.appendChild(key);
            ui.laneEls.push(lane);
            lanes.appendChild(lane);
        });
        ui.lanes.replaceChildren(lanes);
    }

    function render() {
        state.invoices.forEach(inv => { inv.el.style.left = (inv.x * 100).toFixed(2) + '%'; });
    }

    function judge(text, kind) {
        ui.judgement.textContent = text;
        ui.judgement.className = 'judgement' + (kind ? ' ' + kind : '');
        ui.judgement.hidden = false;
        state.judgementLeft = 0.5;
    }

    function flashKey(lane) {
        const el = ui.laneEls[lane];
        el.classList.add('pressed');
        setTimeout(() => el.classList.remove('pressed'), 100);
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.streak.textContent = 'x' + multiplier();
        ui.cashFill.style.width = state.cash + '%';
        ui.cashFill.classList.toggle('low', state.cash < 30);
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
        const lane = LANE_KEYS.findIndex(codes => codes.indexOf(e.code) >= 0);
        if (lane >= 0) {
            e.preventDefault();
            if (!e.repeat) press(lane);
        } else if (e.code === 'Space') {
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
