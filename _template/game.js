/* __GAME_TITLE__: the game itself.
 *
 * Sample game so the template runs end to end: move the dot, collect the
 * squares before the timer runs out. Replace the update/render parts with your
 * game; keep the structure (start/pause/resume, focus, key handling, one loop).
 *
 * Elements come from Resources/html/game.html, which AL loads with SetHtml
 * before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const ROUND_SECONDS = 30;
    const SPEED = 0.5;          // board widths per second
    const PLAYER_SIZE = 0.04;   // fraction of the board's shorter side
    const TARGET_SIZE = 0.05;
    const MOVE_KEYS = {
        ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
        KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0]
    };
    const FLAG = '__gameListenersBound';

    let ui = null;          // element references, refreshed on every start
    let state = null;       // the current round
    let frame = 0;          // requestAnimationFrame id
    let lastTime = 0;
    let observer = null;    // follows the stage's size (FillParent, window resize)
    const held = new Set(); // movement keys currently down

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        held.clear();
        ui = {
            game: document.getElementById('game'),
            stage: document.getElementById('stage'),
            board: document.getElementById('board'),
            overlay: document.getElementById('overlay'),
            title: document.getElementById('overlay-title'),
            text: document.getElementById('overlay-text'),
            again: document.getElementById('play-again'),
            score: document.getElementById('score'),
            best: document.getElementById('best'),
            time: document.getElementById('time')
        };
        if (!ui.game) {
            console.warn('[Game] StartGame called before SetHtml loaded game.html');
            return;
        }
        state = {
            status: 'waiting', // waiting | running | paused | over
            best: (settings && settings.bestScore) || 0,
            score: 0,
            timeLeft: ROUND_SECONDS,
            player: { x: 0.5, y: 0.5 },
            target: randomPoint()
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        if (observer) observer.disconnect();
        observer = new ResizeObserver(resize);
        observer.observe(ui.stage);
        resize();
        updateHud();
        showOverlay(caption('title'), caption('clickToPlay'), false);
        render();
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
        held.clear();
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
        showOverlay(caption('gameOver'), caption('finalScore', state.score), true);
        // One call per round, not per frame: every call is a round trip to the server.
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score }], false);
    }

    function stopLoop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    }

    /* ---- Loop ------------------------------------------------------------ */

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1); // a hidden tab must not teleport the player
        lastTime = now;
        update(dt);
        render();
        if (state.status === 'running') frame = requestAnimationFrame(tick);
    }

    function update(dt) {
        let dx = 0, dy = 0;
        held.forEach(code => { dx += MOVE_KEYS[code][0]; dy += MOVE_KEYS[code][1]; });
        const p = state.player;
        p.x = clamp(p.x + dx * SPEED * dt, 0, 1);
        p.y = clamp(p.y + dy * SPEED * dt, 0, 1);

        if (Math.abs(p.x - state.target.x) < TARGET_SIZE && Math.abs(p.y - state.target.y) < TARGET_SIZE) {
            state.score += 1;
            state.target = randomPoint();
        }

        state.timeLeft -= dt;
        updateHud();
        if (state.timeLeft <= 0) end();
    }

    function render() {
        const canvas = ui.board;
        const ctx = canvas.getContext('2d');
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const unit = Math.min(w, h);
        ctx.clearRect(0, 0, w, h);

        const styles = getComputedStyle(ui.game);
        ctx.fillStyle = styles.getPropertyValue('--target').trim();
        const t = TARGET_SIZE * unit;
        ctx.fillRect(state.target.x * w - t / 2, state.target.y * h - t / 2, t, t);

        ctx.fillStyle = styles.getPropertyValue('--accent').trim();
        ctx.beginPath();
        ctx.arc(state.player.x * w, state.player.y * h, PLAYER_SIZE * unit / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    /* ---- Screen ---------------------------------------------------------- */

    /** Canvas pixels follow its CSS size and the screen's pixel ratio, so it stays sharp. */
    function resize() {
        if (!ui || !ui.board) return;
        const ratio = window.devicePixelRatio || 1;
        const canvas = ui.board;
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
        if (state) render();
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = state.best;
        ui.time.textContent = Math.max(0, Math.ceil(state.timeLeft));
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
        if (e.target.closest('[data-message]')) return; // Play again goes to AL, which calls StartGame
        if (state.status === 'waiting') run();
        else if (state.status === 'paused') resume();
    }

    function onKeyDown(e) {
        if (!state) return;
        if (MOVE_KEYS[e.code]) {
            e.preventDefault(); // keep arrow keys from scrolling the add-in
            if (state.status === 'waiting' || state.status === 'paused') run();
            held.add(e.code);
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            if (state.status === 'running') pause(); else resume();
        } else if (e.key === 'Escape' && state.status === 'running') {
            e.preventDefault(); // handled: the key forwarder will not close the BC page
            pause();
        }
    }

    function onKeyUp(e) {
        held.delete(e.code);
    }

    /** Document and window listeners survive SetHtml and control recreation: bind them once. */
    function bindOnce() {
        if (window[FLAG]) return;
        window[FLAG] = true;
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', pause);      // focus left the add-in: stop the clock
        document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    }

    /* ---- Helpers --------------------------------------------------------- */

    function randomPoint() {
        return { x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8 };
    }

    function clamp(v, lo, hi) {
        return Math.min(hi, Math.max(lo, v));
    }

    return { start, pause, resume };
})();

/* The game procedures of the controladdin object. The starter's own procedures
 * are bound at the bottom of starter.js, which stays identical to upstream. */
window.StartGame = settings => window.Game.start(settings);
window.PauseGame = () => window.Game.pause();
window.ResumeGame = () => window.Game.resume();
