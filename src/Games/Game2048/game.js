/* 2048: the game itself.
 *
 * Turn-based, so there is no animation loop: every move updates the board and
 * renders once. Elements come from Resources/html/game.html, which AL loads
 * with SetHtml before it calls StartGame. Texts come from StarterAddIn.caption().
 */
window.Game = (function () {
    'use strict';

    const SIZE = 4;
    const MAX_UNDO = 20;
    const KEY_DIRECTIONS = {
        ArrowUp: 'UP', KeyW: 'UP',
        ArrowDown: 'DOWN', KeyS: 'DOWN',
        ArrowLeft: 'LEFT', KeyA: 'LEFT',
        ArrowRight: 'RIGHT', KeyD: 'RIGHT'
    };
    const FLAG = '__game2048ListenersBound';

    let ui = null;     // element references, refreshed on every start
    let board = [];
    let score = 0;
    let bestScore = 0;
    let gameOver = false;
    let history = [];

    const caption = function () {
        return window.StarterAddIn.caption.apply(null, arguments);
    };

    /* ---- Game lifecycle -------------------------------------------------- */

    function start(settings) {
        ui = {
            wrapper: document.getElementById('game-wrapper'),
            grid: document.getElementById('grid-container'),
            score: document.getElementById('score'),
            best: document.getElementById('best'),
            overlay: document.getElementById('overlay'),
            overlayMsg: document.getElementById('overlay-msg'),
            undo: document.getElementById('undo-btn')
        };
        if (!ui.wrapper) {
            console.warn('[Game2048] StartGame called before SetHtml loaded game.html');
            return;
        }
        // Assigned, not added: New Game calls StartGame again on the same elements.
        ui.undo.onclick = onUndoClick;
        ui.wrapper.onclick = () => ui.wrapper.focus();
        bindOnce();

        bestScore = (settings && settings.bestScore) || 0;
        score = 0;
        gameOver = false;
        history = [];
        board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
        ui.overlay.hidden = true;
        spawnTile();
        spawnTile();
        render();
        ui.wrapper.focus();
        updateFocusHint();
    }

    function undo() {
        // The score is already saved to the leaderboard at game over, so no undo after that.
        if (!ui || gameOver || history.length === 0) return;
        const snap = history.pop();
        board = snap.board;
        score = snap.score;
        bestScore = snap.bestScore;
        render();
    }

    function end(maxTile) {
        gameOver = true;
        ui.overlayMsg.textContent = maxTile >= 2048 ? caption('reached', maxTile) : caption('gameOver');
        ui.overlay.hidden = false;
        ui.undo.disabled = true;
        Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('OnGameOver', [{ score: score, maxTile: maxTile }], false);
    }

    /* ---- Rules ----------------------------------------------------------- */

    function spawnTile() {
        const empty = [];
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                if (board[r][c] === 0) empty.push({ r, c });
            }
        }
        if (empty.length === 0) return;
        const { r, c } = empty[Math.floor(Math.random() * empty.length)];
        board[r][c] = Math.random() < 0.9 ? 2 : 4;
    }

    function slideLine(line) {
        let arr = line.filter(v => v !== 0);
        for (let i = 0; i < arr.length - 1; i++) {
            if (arr[i] === arr[i + 1]) {
                arr[i] *= 2;
                score += arr[i];
                if (score > bestScore) bestScore = score;
                arr[i + 1] = 0;
            }
        }
        arr = arr.filter(v => v !== 0);
        while (arr.length < SIZE) arr.push(0);
        return arr;
    }

    function move(dir) {
        if (!ui || gameOver) return;
        const prev = JSON.stringify(board);
        const snapshot = { board: board.map(row => [...row]), score, bestScore };

        for (let i = 0; i < SIZE; i++) {
            if (dir === 'LEFT' || dir === 'RIGHT') {
                let row = [...board[i]];
                if (dir === 'RIGHT') row.reverse();
                row = slideLine(row);
                if (dir === 'RIGHT') row.reverse();
                board[i] = row;
            } else {
                let col = board.map(row => row[i]);
                if (dir === 'DOWN') col.reverse();
                col = slideLine(col);
                if (dir === 'DOWN') col.reverse();
                for (let r = 0; r < SIZE; r++) board[r][i] = col[r];
            }
        }

        if (JSON.stringify(board) !== prev) {
            history.push(snapshot);
            if (history.length > MAX_UNDO) history.shift();
            spawnTile();
            render();
            checkState();
        }
    }

    function checkState() {
        let maxTile = 0;
        let canMove = false;
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                maxTile = Math.max(maxTile, board[r][c]);
                if (board[r][c] === 0) canMove = true;
                if (c < SIZE - 1 && board[r][c] === board[r][c + 1]) canMove = true;
                if (r < SIZE - 1 && board[r][c] === board[r + 1][c]) canMove = true;
            }
        }
        if (!canMove) end(maxTile);
    }

    /* ---- Screen ---------------------------------------------------------- */

    function render() {
        ui.score.textContent = score;
        ui.best.textContent = bestScore;
        ui.undo.disabled = gameOver || history.length === 0;
        const cells = document.createDocumentFragment();
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const val = board[r][c];
                const cell = document.createElement('div');
                cell.className = 'tile tile-' + (val > 2048 ? 'super' : val);
                cell.textContent = val > 0 ? val : '';
                cells.appendChild(cell);
            }
        }
        ui.grid.replaceChildren(cells);
    }

    /** Keys only reach the add-in while it has focus; say so when it does not. */
    function updateFocusHint() {
        if (ui && ui.wrapper) ui.wrapper.classList.toggle('is-idle', !document.hasFocus());
    }

    /* ---- Input ----------------------------------------------------------- */

    function onUndoClick() {
        undo();
        ui.wrapper.focus();
    }

    function onKeyDown(e) {
        if (!ui) return;
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyZ') {
            e.preventDefault();
            undo();
            return;
        }
        const dir = KEY_DIRECTIONS[e.code];
        if (dir && !e.altKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault(); // keep arrow keys from scrolling the add-in
            move(dir);
        }
    }

    /** Document and window listeners survive SetHtml and control recreation: bind them once. */
    function bindOnce() {
        if (window[FLAG]) return;
        window[FLAG] = true;
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('focus', updateFocusHint);
        window.addEventListener('blur', updateFocusHint);
    }

    return { start, undo };
})();

/* The game procedures of the controladdin object. The starter's own procedures
 * are bound at the bottom of starter.js, which stays identical to upstream. */
window.StartGame = settings => window.Game.start(settings);
window.Undo = () => window.Game.undo();
