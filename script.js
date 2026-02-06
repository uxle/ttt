/**
 * Tic-Tac-Toe Unified Logic
 * -------------------------
 * 1. Constants
 * 2. Utilities
 * 3. Audio Manager
 * 4. Theme Manager
 * 5. Win Logic
 * 6. Board State
 * 7. UI Renderer
 * 8. Game Controller
 * 9. Initialization
 */

/* --- 1. Constants --- */
const CONFIG = {
    BOARD_SIZE: 3,
    PLAYER_X: 1,
    PLAYER_O: -1,
    NEUTRAL: 0
};

/* --- 2. Utilities --- */
const Utils = {
    getPlayerSvg: (type) => {
        if (type === 'x') {
            return `<svg viewBox="0 0 100 100" class="symbol icon-x"><path d="M25,25 L75,75 M75,25 L25,75" /></svg>`;
        }
        return `<svg viewBox="0 0 100 100" class="symbol icon-o"><circle cx="50" cy="50" r="30" /></svg>`;
    }
};

/* --- 3. Audio Manager --- */
class AudioManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.enabled = true;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3; // Lower volume slightly
            this.masterGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    play(type) {
        if (!this.enabled) return;
        // Init on first interaction
        this.init();
        
        const now = this.ctx.currentTime;
        
        if (type === 'select') {
            this._tone(now, 600, 'sine', 0.1);
            this._tone(now + 0.05, 1200, 'sine', 0.1);
        } else if (type === 'win') {
            [0, 0.1, 0.2].forEach((d, i) => {
                this._tone(now + d, 500 + (i*200), 'triangle', 0.3);
            });
        } else if (type === 'draw') {
            this._tone(now, 300, 'sawtooth', 0.3);
            this._tone(now + 0.2, 250, 'sawtooth', 0.4);
        } else if (type === 'invalid') {
            this._tone(now, 150, 'sawtooth', 0.15);
        }
    }

    _tone(t, freq, type, dur = 0.1) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.value = freq;
        osc.type = type;
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + dur);
    }
}

/* --- 4. Theme Manager --- */
const ThemeManager = {
    init() {
        this.btn = document.getElementById('theme-toggle');
        this.body = document.body;
        
        // Check local storage or system preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            this.body.classList.add('light-theme');
        }

        if (this.btn) {
            this.btn.addEventListener('click', () => this.toggle());
        }
    },

    toggle() {
        this.body.classList.toggle('light-theme');
        const isLight = this.body.classList.contains('light-theme');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
    }
};

/* --- 5. Win Logic --- */
const WinLogic = {
    checkWinner: (grid) => {
        const size = CONFIG.BOARD_SIZE;
        // Rows & Cols
        for (let i = 0; i < size; i++) {
            if (Math.abs(grid[i][0] + grid[i][1] + grid[i][2]) === 3) return grid[i][0];
            if (Math.abs(grid[0][i] + grid[1][i] + grid[2][i]) === 3) return grid[0][i];
        }
        // Diagonals
        if (Math.abs(grid[0][0] + grid[1][1] + grid[2][2]) === 3) return grid[1][1];
        if (Math.abs(grid[0][2] + grid[1][1] + grid[2][0]) === 3) return grid[1][1];
        return null;
    }
};

/* --- 6. Board State --- */
class BoardState {
    constructor() {
        this.reset();
    }
    reset() {
        this.grid = Array.from({ length: CONFIG.BOARD_SIZE }, () => 
            Array(CONFIG.BOARD_SIZE).fill(CONFIG.NEUTRAL)
        );
    }
    makeMove(r, c, player) {
        if (this.grid[r][c] !== CONFIG.NEUTRAL) return false;
        this.grid[r][c] = player;
        return true;
    }
    isFull() {
        return this.grid.every(row => row.every(cell => cell !== CONFIG.NEUTRAL));
    }
}

/* --- 7. UI Renderer --- */
class UIRenderer {
    constructor(callbacks) {
        this.boardEl = document.getElementById('board');
        this.badgeX = document.getElementById('badge-x');
        this.badgeO = document.getElementById('badge-o');
        this.modal = document.getElementById('modal');
        this.winnerIcon = document.getElementById('winnerIcon');
        this.winnerText = document.getElementById('winnerText');
        this.onCubeClick = callbacks.onCubeClick;
    }

    updateHud(currentPlayer) {
        const isX = currentPlayer === CONFIG.PLAYER_X;
        this.badgeX.classList.toggle('active', isX);
        this.badgeO.classList.toggle('active', !isX);
    }

    renderBoard(grid) {
        this.boardEl.innerHTML = '';
        for (let r = 0; r < CONFIG.BOARD_SIZE; r++) {
            for (let c = 0; c < CONFIG.BOARD_SIZE; c++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                
                const val = grid[r][c];
                const cube = document.createElement('div');
                cube.className = val !== CONFIG.NEUTRAL ? 'cube occupied' : 'cube';

                if (val === CONFIG.PLAYER_X) {
                    cube.innerHTML = Utils.getPlayerSvg('x');
                } else if (val === CONFIG.PLAYER_O) {
                    cube.innerHTML = Utils.getPlayerSvg('o');
                } else {
                    // Empty cell interaction
                    cube.onclick = () => this.onCubeClick(r, c);
                }

                cell.appendChild(cube);
                this.boardEl.appendChild(cell);
            }
        }
    }

    showWinModal(winner) {
        let iconHtml = '';
        let title = '';

        if (winner === 'draw') {
            iconHtml = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-muted)"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line></svg>';
            title = 'It\'s a Draw!';
        } else {
            const isX = winner === CONFIG.PLAYER_X;
            iconHtml = Utils.getPlayerSvg(isX ? 'x' : 'o');
            title = isX ? 'Player X Wins!' : 'Player O Wins!';
        }

        this.winnerIcon.innerHTML = iconHtml;
        this.winnerText.innerText = title;
        this.modal.classList.add('visible');
    }

    hideModal() {
        this.modal.classList.remove('visible');
    }
}

/* --- 8. Game Controller --- */
class GameController {
    constructor() {
        this.state = new BoardState();
        this.audio = new AudioManager();
        this.ui = new UIRenderer({
            onCubeClick: (r, c) => this.handleMove(r, c)
        });
        this.currentPlayer = CONFIG.PLAYER_X;
        this.gameActive = true;
        
        this.bindEvents();
        this.init();
    }

    bindEvents() {
        const restartBtn = document.getElementById('btn-restart');
        const modalRestartBtn = document.getElementById('btn-modal-restart');

        if(restartBtn) restartBtn.addEventListener('click', () => this.resetGame());
        if(modalRestartBtn) modalRestartBtn.addEventListener('click', () => this.resetGame());
    }

    init() { 
        this.render(); 
    }

    resetGame() {
        this.state.reset();
        this.currentPlayer = CONFIG.PLAYER_X;
        this.gameActive = true;
        this.ui.hideModal();
        this.audio.play('select');
        this.render();
    }

    handleMove(r, c) {
        if (!this.gameActive) return;

        // Try Move
        if (this.state.makeMove(r, c, this.currentPlayer)) {
            this.audio.play('select');
            this.render(); // Render immediately for responsiveness

            // Check Win logic after render
            setTimeout(() => {
                const winner = WinLogic.checkWinner(this.state.grid);
                
                if (winner) {
                    this.gameActive = false;
                    this.audio.play('win');
                    this.ui.showWinModal(winner);
                } else if (this.state.isFull()) {
                    this.gameActive = false;
                    this.audio.play('draw');
                    this.ui.showWinModal('draw');
                } else {
                    // Switch Turn
                    this.currentPlayer = this.currentPlayer === CONFIG.PLAYER_X ? CONFIG.PLAYER_O : CONFIG.PLAYER_X;
                    this.ui.updateHud(this.currentPlayer);
                }
            }, 100); // Small delay for visual update
        } else {
            this.audio.play('invalid');
        }
    }

    render() {
        this.ui.updateHud(this.currentPlayer);
        this.ui.renderBoard(this.state.grid);
    }
}

/* --- 9. Initialization --- */
window.addEventListener('DOMContentLoaded', () => {
    ThemeManager.init();
    window.gameController = new GameController();
});

