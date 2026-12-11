/* Reconcile: match every bank statement line with its ledger entry before the
 * period closes. Look-alike amounts (transposed digits) are there to trip you.
 *
 * Elements come from Resources/html/game.html, which AL loads with SetHtml
 * before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    // Board size per round; the last entry repeats.
    const ROUNDS = [
        { pairs: 6, cols: 4 },
        { pairs: 8, cols: 4 },
        { pairs: 10, cols: 5 },
        { pairs: 12, cols: 6 },
        { pairs: 15, cols: 6 }
    ];
    const START_TIME = 60;
    const ROUND_TIME = 20;        // added at the start of each later round
    const MISS_PENALTY = 3;       // seconds
    const REVEAL_TIME = 0.8;      // how long a wrong pair stays face up
    const BREAK_TIME = 1.6;       // pause between rounds
    const MAX_STREAK = 5;
    const FLAG = '__reconcileListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };
    const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        ui = {
            game: document.getElementById('game'),
            cards: document.getElementById('cards'),
            overlay: document.getElementById('overlay'),
            title: document.getElementById('overlay-title'),
            text: document.getElementById('overlay-text'),
            again: document.getElementById('play-again'),
            score: document.getElementById('score'),
            best: document.getElementById('best'),
            round: document.getElementById('round'),
            streak: document.getElementById('streak'),
            time: document.getElementById('time'),
            timeFill: document.getElementById('time-fill')
        };
        if (!ui.game) {
            console.warn('[Reconcile] StartGame called before SetHtml loaded game.html');
            return;
        }
        state = {
            status: 'waiting',       // waiting | running | paused | over
            best: (settings && settings.bestScore) || 0,
            score: 0,
            round: 0,
            cleared: 0,
            streak: 1,
            timeLeft: START_TIME,
            timeMax: START_TIME,
            cards: [],
            open: [],                // indexes of face-up, unmatched cards (0-2)
            revealLeft: 0,           // > 0 while a wrong pair is shown
            breakLeft: 0,            // > 0 between rounds
            cursor: 0
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        ui.cards.onclick = onCardClick;
        dealRound();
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
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.cleared), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, rounds: state.cleared }], false);
    }

    function stopLoop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    }

    /* ---- Loop: only the clock and the timed pauses need it --------------- */

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        update(dt);
        if (state.status === 'running') frame = requestAnimationFrame(tick);
    }

    function update(dt) {
        if (state.breakLeft > 0) {
            state.breakLeft -= dt;
            if (state.breakLeft <= 0) {
                hideOverlay();
                dealRound();
            }
            return; // the clock stops between rounds
        }
        if (state.revealLeft > 0) {
            state.revealLeft -= dt;
            if (state.revealLeft <= 0) flipBackOpen();
        }
        state.timeLeft -= dt;
        updateHud();
        if (state.timeLeft <= 0) {
            state.timeLeft = 0;
            updateHud();
            end();
        }
    }

    /* ---- Rules ----------------------------------------------------------- */

    function dealRound() {
        const spec = ROUNDS[Math.min(state.round, ROUNDS.length - 1)];
        if (state.round > 0) {
            state.timeLeft += ROUND_TIME;
            state.timeMax = Math.max(state.timeMax, state.timeLeft);
        }
        state.round += 1;
        const amounts = makeAmounts(spec.pairs);
        const cards = [];
        amounts.forEach((amount, pair) => {
            cards.push({ pair: pair, amount: amount, kind: 'bank', up: false, matched: false });
            cards.push({ pair: pair, amount: amount, kind: 'ledger', up: false, matched: false });
        });
        shuffle(cards);
        state.cards = cards;
        state.open = [];
        state.revealLeft = 0;
        state.cursor = 0;
        ui.cards.style.gridTemplateColumns = 'repeat(' + spec.cols + ', minmax(0, 1fr))';
        ui.cards.style.gridTemplateRows = 'repeat(' + Math.ceil(cards.length / spec.cols) + ', minmax(0, 1fr))';
        buildCards();
        updateHud();
    }

    /**
     * Unique amounts in cents. About half are "look-alikes" of another amount:
     * two digits swapped (1,250.00 / 1,520.00) or a digit off by one.
     */
    function makeAmounts(count) {
        const set = new Set();
        const list = [];
        const add = cents => {
            if (cents >= 100 && !set.has(cents)) { set.add(cents); list.push(cents); return true; }
            return false;
        };
        while (list.length < count) {
            const base = list.length && Math.random() < 0.55 ? lookAlike(list[Math.floor(Math.random() * list.length)]) : randomAmount();
            add(base);
        }
        return list;
    }

    function randomAmount() {
        const digits = 3 + Math.floor(Math.random() * 3);          // 10.00 .. 99,999.99
        const whole = Math.floor(Math.pow(10, digits - 1) * (1 + Math.random() * 9));
        const cents = Math.random() < 0.5 ? 0 : Math.floor(Math.random() * 100);
        return Math.floor(whole / 10) * 100 + cents;
    }

    function lookAlike(cents) {
        const s = String(cents).split('');
        const i = Math.floor(Math.random() * (s.length - 1));
        if (Math.random() < 0.6 && s[i] !== s[i + 1]) {
            const t = s[i]; s[i] = s[i + 1]; s[i + 1] = t;
        } else {
            s[i] = String((Number(s[i]) + (Math.random() < 0.5 ? 1 : 9)) % 10);
        }
        return Number(s.join(''));
    }

    function flip(index) {
        if (state.status !== 'running' || state.breakLeft > 0) return;
        if (state.revealLeft > 0) flipBackOpen();            // impatient player: close the wrong pair now
        const card = state.cards[index];
        if (!card || card.up || card.matched) return;
        card.up = true;
        state.open.push(index);
        if (state.open.length === 2) check();
        refreshCards();
    }

    function check() {
        const a = state.cards[state.open[0]], b = state.cards[state.open[1]];
        if (a.pair === b.pair) {
            a.matched = b.matched = true;
            state.score += 10 * state.streak;
            state.streak = Math.min(MAX_STREAK, state.streak + 1);
            state.open = [];
            if (state.cards.every(c => c.matched)) roundCleared();
        } else {
            a.wrong = b.wrong = true;
            state.streak = 1;
            state.timeLeft = Math.max(0, state.timeLeft - MISS_PENALTY);
            state.revealLeft = REVEAL_TIME;
        }
        updateHud();
    }

    function flipBackOpen() {
        state.open.forEach(i => { state.cards[i].up = false; state.cards[i].wrong = false; });
        state.open = [];
        state.revealLeft = 0;
        refreshCards();
    }

    function roundCleared() {
        state.cleared += 1;
        const bonus = Math.ceil(state.timeLeft) * 2 + state.round * 20;
        state.score += bonus;
        state.breakLeft = BREAK_TIME;
        showOverlay(caption('balanced'), caption('roundBonus', bonus), false);
    }

    function shuffle(list) {
        for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = list[i]; list[i] = list[j]; list[j] = t;
        }
    }

    /* ---- Screen ---------------------------------------------------------- */

    function buildCards() {
        const list = document.createDocumentFragment();
        state.cards.forEach((card, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'card ' + card.kind;
            button.dataset.index = i;
            button.tabIndex = -1;
            const inner = document.createElement('div');
            inner.className = 'card-inner';
            const back = document.createElement('div');
            back.className = 'card-back';
            const face = document.createElement('div');
            face.className = 'card-face';
            const kind = document.createElement('span');
            kind.className = 'card-kind';
            kind.textContent = caption(card.kind);
            const amount = document.createElement('span');
            amount.className = 'card-amount';
            amount.textContent = money.format(card.amount / 100);
            face.appendChild(kind);
            face.appendChild(amount);
            inner.appendChild(back);
            inner.appendChild(face);
            button.appendChild(inner);
            list.appendChild(button);
        });
        ui.cards.replaceChildren(list);
        refreshCards();
    }

    function refreshCards() {
        Array.from(ui.cards.children).forEach((el, i) => {
            const card = state.cards[i];
            el.classList.toggle('up', card.up);
            el.classList.toggle('matched', card.matched);
            el.classList.toggle('wrong', !!card.wrong);
            el.classList.toggle('cursor', i === state.cursor && state.status !== 'waiting');
        });
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.round.textContent = state.round;
        ui.streak.textContent = 'x' + state.streak;
        ui.time.textContent = Math.ceil(state.timeLeft);
        const share = Math.max(0, Math.min(1, state.timeLeft / state.timeMax));
        ui.timeFill.style.width = (share * 100).toFixed(1) + '%';
        ui.timeFill.classList.toggle('low', state.timeLeft < 10);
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

    function onCardClick(e) {
        const el = e.target.closest('.card');
        if (!el || !state) return;
        ui.game.focus();
        state.cursor = Number(el.dataset.index);
        flip(state.cursor);
    }

    function moveCursor(dx, dy) {
        const cols = ROUNDS[Math.min(state.round - 1, ROUNDS.length - 1)].cols;
        const n = state.cards.length;
        let x = state.cursor % cols + dx, y = Math.floor(state.cursor / cols) + dy;
        const rows = Math.ceil(n / cols);
        x = (x + cols) % cols; y = (y + rows) % rows;
        state.cursor = Math.min(n - 1, y * cols + x);
        refreshCards();
    }

    function onKeyDown(e) {
        if (!state || e.altKey || e.ctrlKey || e.metaKey) return;
        const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
        if (arrows[e.code]) {
            e.preventDefault();
            if (state.status === 'running') moveCursor(arrows[e.code][0], arrows[e.code][1]);
        } else if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            if (state.status === 'waiting' || state.status === 'paused') run();
            else flip(state.cursor);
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

    return { start, pause, resume };
})();

window.StartGame = settings => window.Game.start(settings);
window.PauseGame = () => window.Game.pause();
window.ResumeGame = () => window.Game.resume();
