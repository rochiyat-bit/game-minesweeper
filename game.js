// Konfigurasi game
const DIFFICULTIES = {
    easy: { rows: 8, cols: 8, mines: 10 },
    medium: { rows: 12, cols: 12, mines: 20 },
    hard: { rows: 16, cols: 16, mines: 40 }
};

// Game state
class MinesweeperGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.difficulty = 'easy';
        this.flagMode = false;
        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;
        this.timer = 0;
        this.timerInterval = null;
        this.touchStartTime = 0;
        this.longPressTimer = null;
        this.currentTouchCell = null;

        this.init();
        this.setupEventListeners();
        this.loadHighScore();
    }

    init() {
        const config = DIFFICULTIES[this.difficulty];
        this.rows = config.rows;
        this.cols = config.cols;
        this.mineCount = config.mines;
        this.flagCount = 0;

        // Hitung ukuran cell berdasarkan layar
        this.calculateCellSize();

        // Buat board
        this.board = this.createEmptyBoard();
        this.revealed = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        this.flags = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));

        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;
        this.timer = 0;
        this.flagCount = 0;

        this.stopTimer();
        this.updateDisplay();
        this.draw();
    }

    calculateCellSize() {
        const config = DIFFICULTIES[this.difficulty];
        const maxWidth = Math.min(700, window.innerWidth - 60);
        const maxHeight = window.innerHeight * 0.6;

        const cellWidth = Math.floor(maxWidth / config.cols);
        const cellHeight = Math.floor(maxHeight / config.rows);

        this.cellSize = Math.min(cellWidth, cellHeight, 50);
        this.canvas.width = this.cellSize * config.cols;
        this.canvas.height = this.cellSize * config.rows;
    }

    createEmptyBoard() {
        return Array(this.rows).fill(null).map(() => Array(this.cols).fill(0));
    }

    placeMines(excludeRow, excludeCol) {
        let minesPlaced = 0;
        while (minesPlaced < this.mineCount) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);

            // Jangan taruh mine di klik pertama atau di cell yang sudah ada mine
            if ((row === excludeRow && col === excludeCol) || this.board[row][col] === -1) {
                continue;
            }

            this.board[row][col] = -1; // -1 = mine
            minesPlaced++;

            // Update angka di sekitar mine
            this.updateAdjacentNumbers(row, col);
        }
    }

    updateAdjacentNumbers(row, col) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const newRow = row + dr;
                const newCol = col + dc;

                if (this.isValidCell(newRow, newCol) && this.board[newRow][newCol] !== -1) {
                    this.board[newRow][newCol]++;
                }
            }
        }
    }

    isValidCell(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }

    revealCell(row, col) {
        if (!this.isValidCell(row, col) || this.revealed[row][col] || this.flags[row][col]) {
            return;
        }

        // Jika klik pertama, place mines
        if (this.firstClick) {
            this.placeMines(row, col);
            this.firstClick = false;
            this.startTimer();
        }

        this.revealed[row][col] = true;

        // Jika mine, game over
        if (this.board[row][col] === -1) {
            this.endGame(false);
            return;
        }

        // Jika cell kosong (0), reveal adjacent cells
        if (this.board[row][col] === 0) {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr !== 0 || dc !== 0) {
                        this.revealCell(row + dr, col + dc);
                    }
                }
            }
        }

        // Check jika menang
        this.checkWin();
        this.draw();
    }

    toggleFlag(row, col) {
        if (!this.isValidCell(row, col) || this.revealed[row][col] || this.gameOver) {
            return;
        }

        this.flags[row][col] = !this.flags[row][col];
        this.flagCount += this.flags[row][col] ? 1 : -1;
        this.updateDisplay();
        this.draw();
    }

    checkWin() {
        let unrevealedNonMines = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (!this.revealed[row][col] && this.board[row][col] !== -1) {
                    unrevealedNonMines++;
                }
            }
        }

        if (unrevealedNonMines === 0) {
            this.endGame(true);
        }
    }

    endGame(won) {
        this.gameOver = true;
        this.gameWon = won;
        this.stopTimer();

        // Reveal semua cells
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                this.revealed[row][col] = true;
            }
        }

        this.draw();
        this.showGameOver(won);

        if (won) {
            this.updateHighScore();
        }
    }

    showGameOver(won) {
        const gameOverDiv = document.getElementById('game-over');
        const resultTitle = document.getElementById('game-result');
        const resultMessage = document.getElementById('game-message');

        if (won) {
            resultTitle.textContent = '🎉 Menang!';
            resultTitle.style.color = '#4CAF50';
            resultMessage.textContent = `Selamat! Anda menyelesaikan game dalam ${this.timer} detik!`;
        } else {
            resultTitle.textContent = '💥 Kalah!';
            resultTitle.style.color = '#f44336';
            resultMessage.textContent = 'Anda menginjak bom! Coba lagi!';
        }

        gameOverDiv.classList.remove('hidden');
    }

    hideGameOver() {
        document.getElementById('game-over').classList.add('hidden');
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            document.getElementById('timer').textContent = this.timer;
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateDisplay() {
        document.getElementById('timer').textContent = this.timer;
        document.getElementById('mines-count').textContent = this.mineCount - this.flagCount;
    }

    loadHighScore() {
        const highScore = localStorage.getItem(`minesweeper-highscore-${this.difficulty}`);
        if (highScore) {
            document.getElementById('high-score').textContent = `${highScore}s`;
        } else {
            document.getElementById('high-score').textContent = '-';
        }
    }

    updateHighScore() {
        const currentHighScore = localStorage.getItem(`minesweeper-highscore-${this.difficulty}`);
        if (!currentHighScore || this.timer < parseInt(currentHighScore)) {
            localStorage.setItem(`minesweeper-highscore-${this.difficulty}`, this.timer);
            document.getElementById('high-score').textContent = `${this.timer}s`;
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                this.drawCell(row, col);
            }
        }
    }

    drawCell(row, col) {
        const x = col * this.cellSize;
        const y = row * this.cellSize;
        const size = this.cellSize;

        // Background
        if (this.revealed[row][col]) {
            if (this.board[row][col] === -1) {
                // Mine
                this.ctx.fillStyle = this.gameWon ? '#4CAF50' : '#f44336';
            } else {
                this.ctx.fillStyle = '#e0e0e0';
            }
        } else {
            this.ctx.fillStyle = '#bdbdbd';
        }

        this.ctx.fillRect(x, y, size, size);

        // Border
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, size, size);

        // Content
        if (this.revealed[row][col]) {
            if (this.board[row][col] === -1) {
                // Draw mine
                this.drawMine(x, y, size);
            } else if (this.board[row][col] > 0) {
                // Draw number
                this.drawNumber(x, y, size, this.board[row][col]);
            }
        } else if (this.flags[row][col]) {
            // Draw flag
            this.drawFlag(x, y, size);
        }

        // Hover effect untuk unrevealed cells
        if (!this.revealed[row][col] && !this.gameOver) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            this.ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        }
    }

    drawMine(x, y, size) {
        const centerX = x + size / 2;
        const centerY = y + size / 2;
        const radius = size * 0.3;

        // Mine body
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.fill();

        // Mine spikes
        const spikeLength = size * 0.15;
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI) / 4;
            this.ctx.beginPath();
            this.ctx.moveTo(centerX, centerY);
            this.ctx.lineTo(
                centerX + Math.cos(angle) * (radius + spikeLength),
                centerY + Math.sin(angle) * (radius + spikeLength)
            );
            this.ctx.stroke();
        }
    }

    drawNumber(x, y, size, number) {
        const colors = ['', '#2196F3', '#4CAF50', '#f44336', '#9C27B0', '#FF9800', '#00BCD4', '#E91E63', '#795548'];
        this.ctx.fillStyle = colors[number];
        this.ctx.font = `bold ${size * 0.6}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(number, x + size / 2, y + size / 2);
    }

    drawFlag(x, y, size) {
        const centerX = x + size / 2;
        const centerY = y + size / 2;

        // Flag pole
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - size * 0.1, centerY - size * 0.3);
        this.ctx.lineTo(centerX - size * 0.1, centerY + size * 0.3);
        this.ctx.stroke();

        // Flag
        this.ctx.fillStyle = '#f44336';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - size * 0.1, centerY - size * 0.3);
        this.ctx.lineTo(centerX + size * 0.25, centerY - size * 0.15);
        this.ctx.lineTo(centerX - size * 0.1, centerY);
        this.ctx.closePath();
        this.ctx.fill();
    }

    getCellFromCoordinates(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;

        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;

        const col = Math.floor(x / this.cellSize);
        const row = Math.floor(y / this.cellSize);

        return { row, col };
    }

    handleClick(row, col) {
        if (this.gameOver) return;

        if (this.flagMode) {
            this.toggleFlag(row, col);
        } else {
            this.revealCell(row, col);
        }
    }

    handleRightClick(row, col) {
        if (this.gameOver) return;
        this.toggleFlag(row, col);
    }

    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('click', (e) => {
            const { row, col } = this.getCellFromCoordinates(e.clientX, e.clientY);
            if (this.isValidCell(row, col)) {
                this.handleClick(row, col);
            }
        });

        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const { row, col } = this.getCellFromCoordinates(e.clientX, e.clientY);
            if (this.isValidCell(row, col)) {
                this.handleRightClick(row, col);
            }
        });

        // Touch events untuk mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const { row, col } = this.getCellFromCoordinates(touch.clientX, touch.clientY);

            if (this.isValidCell(row, col)) {
                this.currentTouchCell = { row, col };
                this.touchStartTime = Date.now();

                // Long press untuk flag
                this.longPressTimer = setTimeout(() => {
                    this.handleRightClick(row, col);
                    this.currentTouchCell = null;
                }, 500);
            }
        });

        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.longPressTimer) {
                clearTimeout(this.longPressTimer);
                this.longPressTimer = null;
            }
        });

        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();

            if (this.longPressTimer) {
                clearTimeout(this.longPressTimer);
                this.longPressTimer = null;
            }

            const touchDuration = Date.now() - this.touchStartTime;

            if (this.currentTouchCell && touchDuration < 500) {
                this.handleClick(this.currentTouchCell.row, this.currentTouchCell.col);
            }

            this.currentTouchCell = null;
        });

        // Controls
        document.getElementById('new-game').addEventListener('click', () => {
            this.hideGameOver();
            this.init();
        });

        document.getElementById('play-again').addEventListener('click', () => {
            this.hideGameOver();
            this.init();
        });

        document.getElementById('flag-mode').addEventListener('click', (e) => {
            this.flagMode = !this.flagMode;
            e.target.textContent = this.flagMode ? 'Mode: Bendera 🚩' : 'Mode: Buka';
            e.target.classList.toggle('active');
        });

        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.difficulty = e.target.value;
            this.hideGameOver();
            this.init();
            this.loadHighScore();
        });

        // Resize handler
        window.addEventListener('resize', () => {
            this.calculateCellSize();
            this.draw();
        });
    }
}

// Initialize game saat halaman dimuat
let game;
window.addEventListener('DOMContentLoaded', () => {
    game = new MinesweeperGame();
});
