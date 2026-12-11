/* Warehouse Rush: drive a forklift, pick items from shelves, ship them at the
 * dock before each sales order runs out of time.
 *
 * Elements come from Resources/html/game.html, which AL loads with SetHtml
 * before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    // Digits are shelves holding that item type, D is the shipping dock.
    const MAP = [
        '...........',
        '.00.11.22..',
        '..........D',
        '..........D',
        '.33.44.00.D',
        '...........',
        '.11.22.33..'
    ];
    const ROWS = MAP.length;
    const COLS = MAP[0].length;
    const START = { x: 0, y: 3 };
    const ITEM_TYPES = 5;
    const CAPACITY = 3;
    const LIVES = 3;
    const MAX_ORDERS = 4;
    const MOVE_INTERVAL = 0.11;   // seconds between steps while a key is held
    const KEY_DIRS = {
        ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
        KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0]
    };
    const FLAG = '__warehouseRushListenersBound';

    let ui = null;
    let state = null;
    let frame = 0;
    let lastTime = 0;
    let observer = null;
    const held = [];          // direction keys down, most recent last

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };

    /* ---- Round lifecycle ------------------------------------------------- */

    function start(settings) {
        stopLoop();
        held.length = 0;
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
            shipped: document.getElementById('shipped'),
            lives: document.getElementById('lives'),
            orders: document.getElementById('order-list')
        };
        if (!ui.game) {
            console.warn('[WarehouseRush] StartGame called before SetHtml loaded game.html');
            return;
        }
        state = {
            status: 'waiting',
            best: (settings && settings.bestScore) || 0,
            score: 0,
            shipped: 0,
            lives: LIVES,
            elapsed: 0,
            player: { x: START.x, y: START.y, dx: 1, dy: 0 },
            carried: [],
            orders: [],
            nextOrderId: 1,
            spawnIn: 0,             // first order arrives at once
            moveCooldown: 0,
            flash: 0,               // red flash after a missed order
            ordersDirty: true
        };
        bindOnce();
        ui.overlay.onclick = onOverlayClick; // assigned, not added: StartGame can run again on the same elements
        if (observer) observer.disconnect();
        observer = new ResizeObserver(resize);
        observer.observe(ui.stage);
        resize();
        updateHud();
        renderOrders();
        showOverlay(caption('title'), caption('intro') + ' ' + caption('clickToPlay'), false);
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
        held.length = 0;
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
        render();
        showOverlay(caption('gameOver'), caption('finalScore', state.score, state.shipped), true);
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: state.score, shipped: state.shipped }], false);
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

    function update(dt) {
        state.elapsed += dt;
        state.flash = Math.max(0, state.flash - dt);

        // Driving: step at a steady rate while a direction key is held.
        state.moveCooldown -= dt;
        if (held.length && state.moveCooldown <= 0) {
            const dir = KEY_DIRS[held[held.length - 1]];
            step(dir[0], dir[1]);
            state.moveCooldown = MOVE_INTERVAL;
        }

        // New orders arrive faster as the shift goes on.
        state.spawnIn -= dt;
        if (state.spawnIn <= 0 && state.orders.length < MAX_ORDERS) {
            addOrder();
            state.spawnIn = Math.max(3.5, 9 - state.shipped * 0.35);
        }

        // Order clocks.
        for (let i = state.orders.length - 1; i >= 0; i--) {
            const order = state.orders[i];
            order.timeLeft -= dt;
            if (order.timeLeft <= 0) {
                state.orders.splice(i, 1);
                state.lives -= 1;
                state.flash = 0.4;
                state.ordersDirty = true;
            }
        }

        updateHud();
        if (state.ordersDirty) renderOrders(); else updateOrderBars();
        if (state.lives <= 0) end();
    }

    /* ---- Rules ----------------------------------------------------------- */

    function cellAt(x, y) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
        return MAP[y][x];
    }

    /** Moves one cell, or picks/ships when the forklift drives into a shelf/dock. */
    function step(dx, dy) {
        const p = state.player;
        p.dx = dx; p.dy = dy;
        const target = cellAt(p.x + dx, p.y + dy);
        if (target === '.') {
            p.x += dx; p.y += dy;
        } else if (target === 'D') {
            ship();
        } else if (/[0-9]/.test(target)) {
            if (state.carried.length < CAPACITY) state.carried.push(Number(target));
        }
    }

    function addOrder() {
        const size = 1 + Math.min(2, Math.floor(Math.random() * (1 + state.shipped / 4)));
        const items = [];
        for (let i = 0; i < size; i++) items.push(Math.floor(Math.random() * ITEM_TYPES));
        const time = 14 + size * 6 - Math.min(state.shipped, 12) * 0.5;
        state.orders.push({
            id: state.nextOrderId++,
            items: items,
            filled: items.map(() => false),
            timeLeft: time,
            timeTotal: time
        });
        state.ordersDirty = true;
    }

    /** Every carried item goes to the oldest order that still needs it; the rest stay on the forks. */
    function ship() {
        const keep = [];
        state.carried.forEach(type => {
            for (const order of state.orders) {
                const slot = order.items.findIndex((t, i) => t === type && !order.filled[i]);
                if (slot >= 0) {
                    order.filled[slot] = true;
                    state.score += 10;
                    return;
                }
            }
            keep.push(type);
        });
        state.carried = keep;
        for (let i = state.orders.length - 1; i >= 0; i--) {
            const order = state.orders[i];
            if (order.filled.every(Boolean)) {
                state.score += 25 + Math.ceil(order.timeLeft) * 2;
                state.shipped += 1;
                state.orders.splice(i, 1);
            }
        }
        state.ordersDirty = true;
    }

    /* ---- Screen ---------------------------------------------------------- */

    function resize() {
        if (!ui || !ui.board) return;
        const ratio = window.devicePixelRatio || 1;
        const canvas = ui.board;
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
        if (state) render();
    }

    function render() {
        const canvas = ui.board;
        const ctx = canvas.getContext('2d');
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const css = getComputedStyle(ui.game);
        const color = name => css.getPropertyValue(name).trim();
        const cell = Math.floor(Math.min(w / COLS, h / ROWS));
        const ox = Math.floor((w - cell * COLS) / 2), oy = Math.floor((h - cell * ROWS) / 2);
        ctx.clearRect(0, 0, w, h);

        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                const c = MAP[y][x], px = ox + x * cell, py = oy + y * cell;
                ctx.fillStyle = color('--grid');
                ctx.fillRect(px, py, cell, cell);
                ctx.fillStyle = color('--floor');
                ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
                if (c === 'D') {
                    ctx.fillStyle = color('--dock');
                    for (let s = 0; s < 4; s++) ctx.fillRect(px + 3, py + 3 + s * (cell - 6) / 4, cell - 6, (cell - 6) / 8);
                } else if (/[0-9]/.test(c)) {
                    ctx.fillStyle = color('--shelf');
                    ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
                    ctx.fillStyle = color('--shelf-top');
                    ctx.fillRect(px + 4, py + 4, cell - 8, cell - 8);
                    drawItem(ctx, Number(c), px + cell / 2, py + cell / 2, cell * 0.26, color);
                }
            }
        }

        // Forklift: body, forks toward the facing direction, load on top.
        const p = state.player;
        const cx = ox + p.x * cell + cell / 2, cy = oy + p.y * cell + cell / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.atan2(p.dy, p.dx));
        ctx.fillStyle = '#605e5c';
        ctx.fillRect(cell * 0.2, -cell * 0.22, cell * 0.3, cell * 0.08);
        ctx.fillRect(cell * 0.2, cell * 0.14, cell * 0.3, cell * 0.08);
        ctx.fillStyle = color('--forklift');
        roundRect(ctx, -cell * 0.32, -cell * 0.3, cell * 0.56, cell * 0.6, cell * 0.1);
        ctx.fill();
        ctx.restore();
        state.carried.forEach((type, i) => {
            drawItem(ctx, type, cx - cell * 0.2 + i * cell * 0.2, cy, cell * 0.11, color);
        });

        if (state.flash > 0) {
            ctx.fillStyle = 'rgba(209, 52, 56, ' + (state.flash * 0.6) + ')';
            ctx.fillRect(0, 0, w, h);
        }
    }

    function drawItem(ctx, type, x, y, r, color) {
        ctx.fillStyle = color('--t' + type);
        ctx.beginPath();
        if (type === 0) {
            ctx.arc(x, y, r, 0, Math.PI * 2);
        } else if (type === 1) {
            ctx.rect(x - r, y - r, r * 2, r * 2);
        } else if (type === 2) {
            ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r); ctx.lineTo(x - r, y + r);
        } else if (type === 3) {
            ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
        } else {
            for (let i = 0; i < 6; i++) {
                const a = Math.PI / 3 * i;
                ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
            }
        }
        ctx.closePath();
        ctx.fill();
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function updateHud() {
        ui.score.textContent = state.score;
        ui.best.textContent = Math.max(state.best, state.score);
        ui.shipped.textContent = state.shipped;
        ui.lives.textContent = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(LIVES - Math.max(0, state.lives));
    }

    /** Rebuilds the order cards; only when orders change, not every frame. */
    function renderOrders() {
        const list = document.createDocumentFragment();
        state.orders.forEach(order => {
            const card = document.createElement('div');
            card.className = 'order';
            card.dataset.id = order.id;
            const items = document.createElement('div');
            items.className = 'order-items';
            order.items.forEach((type, i) => {
                const chip = document.createElement('span');
                chip.className = 'chip t' + type + (order.filled[i] ? ' done' : '');
                items.appendChild(chip);
            });
            const bar = document.createElement('div');
            bar.className = 'order-bar';
            bar.appendChild(document.createElement('div'));
            card.appendChild(items);
            card.appendChild(bar);
            list.appendChild(card);
        });
        ui.orders.replaceChildren(list);
        state.ordersDirty = false;
        updateOrderBars();
    }

    function updateOrderBars() {
        Array.from(ui.orders.children).forEach((card, i) => {
            const order = state.orders[i];
            if (!order) return;
            const share = Math.max(0, order.timeLeft / order.timeTotal);
            card.lastChild.firstChild.style.width = (share * 100).toFixed(1) + '%';
            card.classList.toggle('urgent', share < 0.3);
        });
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
        if (!state || e.altKey || e.ctrlKey || e.metaKey) return;
        if (KEY_DIRS[e.code]) {
            e.preventDefault();
            if (state.status === 'waiting' || state.status === 'paused') run();
            if (state.status !== 'running') return;
            if (!held.includes(e.code)) {
                held.push(e.code);
                const dir = KEY_DIRS[e.code];
                step(dir[0], dir[1]);          // react at once, then repeat while held
                state.moveCooldown = MOVE_INTERVAL * 1.6;
                render();
            }
        } else if (e.code === 'Space') {
            e.preventDefault();
            if (state.status === 'running') state.carried.pop();
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            if (state.status === 'running') pause(); else resume();
        } else if (e.key === 'Escape' && state.status === 'running') {
            e.preventDefault();
            pause();
        }
    }

    function onKeyUp(e) {
        const i = held.indexOf(e.code);
        if (i >= 0) held.splice(i, 1);
    }

    function bindOnce() {
        if (window[FLAG]) return;
        window[FLAG] = true;
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', pause);
        document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    }

    return { start, pause, resume };
})();

window.StartGame = settings => window.Game.start(settings);
window.PauseGame = () => window.Game.pause();
window.ResumeGame = () => window.Game.resume();
