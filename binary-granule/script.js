const PIECES = {
    white: {
        king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙'
    },
    black: {
        king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟'
    }
};

const INITIAL_BOARD = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'], // 0: Black pieces
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'], // 1: Black pawns
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'], // 6: White pawns
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']  // 7: White pieces
];

class ChessGame {
    constructor(mode = 'human', playerColor = 'white') {
        this.mode = mode; // 'human' or 'ai'
        this.playerColor = playerColor; // 'white' or 'black'
        this.aiColor = mode === 'ai' ? (playerColor === 'white' ? 'black' : 'white') : null;

        this.board = JSON.parse(JSON.stringify(INITIAL_BOARD)); // Deep copy
        this.turn = 'white';
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.isGameOver = false;
        this.capturedWhite = [];
        this.capturedBlack = [];

        this.boardElement = document.getElementById('chessboard');
        this.turnText = document.getElementById('turn-text');
        this.turnDot = document.getElementById('turn-dot');
        this.statusMessage = document.getElementById('status-message');
        this.capturedWhiteEl = document.getElementById('captured-white');
        this.capturedBlackEl = document.getElementById('captured-black');

        this.initializeBoard();
        this.initializeBoard();
        // this.addEventListeners(); // Removed as it is not defined and listeners are handled in renderBoard/globally

        // If AI is White, make first move
        if (this.mode === 'ai' && this.aiColor === 'white') {
            setTimeout(() => this.makeAIMove(), 500);
        }
    }

    initializeBoard() {
        this.renderBoard();
        this.updateUI();
    }

    renderBoard() {
        this.boardElement.innerHTML = '';
        // If player is black, we could flip board here, but keeping it simple for now (White at bottom)
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.classList.add('square');
                square.classList.add((row + col) % 2 === 0 ? 'light' : 'dark');
                square.dataset.row = row;
                square.dataset.col = col;

                const pieceCode = this.board[row][col];
                if (pieceCode) {
                    const color = pieceCode === pieceCode.toUpperCase() ? 'white' : 'black';
                    const type = pieceCode.toLowerCase();
                    let symbol = '';

                    // Map internal codes to symbols
                    if (type === 'p') symbol = color === 'white' ? PIECES.white.pawn : PIECES.black.pawn;
                    else if (type === 'r') symbol = color === 'white' ? PIECES.white.rook : PIECES.black.rook;
                    else if (type === 'n') symbol = color === 'white' ? PIECES.white.knight : PIECES.black.knight;
                    else if (type === 'b') symbol = color === 'white' ? PIECES.white.bishop : PIECES.black.bishop;
                    else if (type === 'q') symbol = color === 'white' ? PIECES.white.queen : PIECES.black.queen;
                    else if (type === 'k') symbol = color === 'white' ? PIECES.white.king : PIECES.black.king;

                    const pieceSpan = document.createElement('span');
                    pieceSpan.classList.add('piece', color);
                    pieceSpan.textContent = symbol;
                    square.appendChild(pieceSpan);
                }

                // Highlights
                if (this.selectedSquare && this.selectedSquare.row === row && this.selectedSquare.col === col) {
                    square.classList.add('selected');
                }

                if (this.possibleMoves.some(m => m.row === row && m.col === col)) {
                    if (this.board[row][col]) {
                        square.classList.add('valid-capture');
                    } else {
                        square.classList.add('valid-move');
                    }
                }

                // Check highlight (simplified: if king is in check, highlight it)
                // TODO: Implement full check detection logic for highlighting

                square.addEventListener('click', () => this.handleSquareClick(row, col));
                this.boardElement.appendChild(square);
            }
        }
    }

    handleSquareClick(row, col) {
        if (this.isGameOver) return;

        // Prevent human from moving during AI turn
        if (this.mode === 'ai' && this.turn === this.aiColor) return;

        const clickedPiece = this.board[row][col];
        const isOwnPiece = clickedPiece && this.getPieceColor(clickedPiece) === this.turn;

        // If selecting own piece
        if (isOwnPiece) {
            this.selectedSquare = { row, col };
            this.possibleMoves = this.getValidMoves(row, col, this.board);
            this.renderBoard();
            return;
        }

        // If moving to a valid square
        if (this.selectedSquare) {
            const move = this.possibleMoves.find(m => m.row === row && m.col === col);
            if (move) {
                this.executeMove(this.selectedSquare, { row, col });
                this.selectedSquare = null;
                this.possibleMoves = [];
                this.switchTurn();
                this.renderBoard();
            } else {
                // Deselect if clicking invalid empty square or enemy piece not attackable (logic handled by isOwnPiece check above mostly)
                this.selectedSquare = null;
                this.possibleMoves = [];
                this.renderBoard();
            }
        }
    }

    getPieceColor(code) {
        if (!code) return null;
        return code === code.toUpperCase() ? 'white' : 'black';
    }

    getValidMoves(row, col, board) {
        const piece = board[row][col];
        if (!piece) return [];

        const type = piece.toLowerCase();
        const color = this.getPieceColor(piece);
        let moves = [];

        // Basic movement logic (without check validation yet)
        if (type === 'p') moves = this.getPawnMoves(row, col, color, board);
        else if (type === 'r') moves = this.getSlidingMoves(row, col, [[0, 1], [0, -1], [1, 0], [-1, 0]], board);
        else if (type === 'b') moves = this.getSlidingMoves(row, col, [[1, 1], [1, -1], [-1, 1], [-1, -1]], board);
        else if (type === 'q') moves = this.getSlidingMoves(row, col, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]], board);
        else if (type === 'n') moves = this.getKnightMoves(row, col, board);
        else if (type === 'k') moves = this.getKingMoves(row, col, board);

        // Filter moves that would leave own king in check
        const validMoves = moves.filter(move => !this.wouldBeCheck(color, board, { row, col }, move));
        return validMoves;
    }

    getPawnMoves(row, col, color, board) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;

        // Move forward 1
        if (this.isValidPos(row + direction, col) && !board[row + direction][col]) {
            moves.push({ row: row + direction, col: col });
            // Move forward 2
            if (row === startRow && this.isValidPos(row + direction * 2, col) && !board[row + direction * 2][col]) {
                moves.push({ row: row + direction * 2, col: col });
            }
        }

        // Captures
        const captureOffsets = [[direction, -1], [direction, 1]];
        for (let offset of captureOffsets) {
            const r = row + offset[0];
            const c = col + offset[1];
            if (this.isValidPos(r, c)) {
                const target = board[r][c];
                if (target && this.getPieceColor(target) !== color) {
                    moves.push({ row: r, col: c });
                }
            }
        }
        return moves;
    }

    getSlidingMoves(row, col, directions, board) {
        const moves = [];
        const myColor = this.getPieceColor(board[row][col]);

        for (let d of directions) {
            let r = row + d[0];
            let c = col + d[1];
            while (this.isValidPos(r, c)) {
                const target = board[r][c];
                if (!target) {
                    moves.push({ row: r, col: c });
                } else {
                    if (this.getPieceColor(target) !== myColor) {
                        moves.push({ row: r, col: c });
                    }
                    break; // Blocked
                }
                r += d[0];
                c += d[1];
            }
        }
        return moves;
    }

    getKnightMoves(row, col, board) {
        const moves = [];
        const offsets = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        const myColor = this.getPieceColor(board[row][col]);

        for (let o of offsets) {
            const r = row + o[0];
            const c = col + o[1];
            if (this.isValidPos(r, c)) {
                const target = board[r][c];
                if (!target || this.getPieceColor(target) !== myColor) {
                    moves.push({ row: r, col: c });
                }
            }
        }
        return moves;
    }

    getKingMoves(row, col, board) {
        const moves = [];
        const offsets = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        const myColor = this.getPieceColor(board[row][col]);

        for (let o of offsets) {
            const r = row + o[0];
            const c = col + o[1];
            if (this.isValidPos(r, c)) {
                const target = board[r][c];
                if (!target || this.getPieceColor(target) !== myColor) {
                    moves.push({ row: r, col: c });
                }
            }
        }
        return moves;
    }

    isValidPos(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    wouldBeCheck(color, board, from, to) {
        // Simulate move
        const tempBoard = board.map(r => [...r]);
        tempBoard[to.row][to.col] = tempBoard[from.row][from.col];
        tempBoard[from.row][from.col] = null;

        // Find King
        let kingPos;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = tempBoard[r][c];
                if (p && p.toLowerCase() === 'k' && this.getPieceColor(p) === color) {
                    kingPos = { row: r, col: c };
                    break;
                }
            }
        }

        // If king captured (shouldn't happen in valid chess but good for safety), return true
        if (!kingPos) return true;

        // Check if any enemy piece can attack kingPos
        const enemyColor = color === 'white' ? 'black' : 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = tempBoard[r][c];
                if (p && this.getPieceColor(p) === enemyColor) {
                    // We need raw moves without check recursion to avoid infinite loop
                    // So we can't use getValidMoves here. We need a helper that just gets attackable squares.
                    // For simplicity, we can reuse the move logic but we need to be careful not to call wouldBeCheck again.
                    // Let's extract raw move logic.
                    if (this.canPieceAttack(r, c, kingPos.row, kingPos.col, tempBoard)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    canPieceAttack(fromRow, fromCol, targetRow, targetCol, board) {
        const piece = board[fromRow][fromCol];
        const type = piece.toLowerCase();
        const color = this.getPieceColor(piece);

        // Reuse logic but targeted
        let moves = [];
        if (type === 'p') {
            // Pawns attack diagonally
            const direction = color === 'white' ? -1 : 1;
            if (targetRow === fromRow + direction && Math.abs(targetCol - fromCol) === 1) return true;
            return false;
        }
        else if (type === 'r') moves = this.getSlidingMoves(fromRow, fromCol, [[0, 1], [0, -1], [1, 0], [-1, 0]], board);
        else if (type === 'b') moves = this.getSlidingMoves(fromRow, fromCol, [[1, 1], [1, -1], [-1, 1], [-1, -1]], board);
        else if (type === 'q') moves = this.getSlidingMoves(fromRow, fromCol, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]], board);
        else if (type === 'n') moves = this.getKnightMoves(fromRow, fromCol, board);
        else if (type === 'k') moves = this.getKingMoves(fromRow, fromCol, board);

        return moves.some(m => m.row === targetRow && m.col === targetCol);
    }

    executeMove(from, to) {
        const piece = this.board[from.row][from.col];
        const target = this.board[to.row][to.col];

        if (target) {
            if (this.getPieceColor(target) === 'white') this.capturedWhite.push(target);
            else this.capturedBlack.push(target);
            this.updateCapturedUI();
        }

        this.board[to.row][to.col] = piece;
        this.board[from.row][from.col] = null;

        // Promotion (Auto-Queen for simplicity)
        if (piece.toLowerCase() === 'p') {
            if ((this.turn === 'white' && to.row === 0) || (this.turn === 'black' && to.row === 7)) {
                this.board[to.row][to.col] = this.turn === 'white' ? 'Q' : 'q';
            }
        }
    }

    switchTurn() {
        this.turn = this.turn === 'white' ? 'black' : 'white';
        this.updateUI();
        this.checkGameStatus();

        if (!this.isGameOver && this.mode === 'ai' && this.turn === this.aiColor) {
            setTimeout(() => this.makeAIMove(), 500);
        }
    }

    makeAIMove() {
        try {
            console.log(`AI (${this.aiColor}) thinking...`);
            const allMoves = [];
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (this.board[r][c] && this.getPieceColor(this.board[r][c]) === this.aiColor) {
                        const moves = this.getValidMoves(r, c, this.board);
                        moves.forEach(m => {
                            allMoves.push({ from: { row: r, col: c }, to: m });
                        });
                    }
                }
            }

            if (allMoves.length === 0) {
                console.log("AI has no valid moves.");
                return;
            }

            const getPieceValue = (code) => {
                if (!code) return 0;
                const type = code.toLowerCase();
                if (type === 'q') return 9;
                if (type === 'r') return 5;
                if (type === 'b') return 3;
                if (type === 'n') return 3;
                if (type === 'p') return 1;
                return 0;
            };

            let bestMove = null;
            let maxScore = -Infinity;
            const opponentColor = this.aiColor === 'white' ? 'black' : 'white';

            // Shuffle moves for randomness in equal situations
            allMoves.sort(() => Math.random() - 0.5);

            for (const move of allMoves) {
                // 1. Check for Checkmate (Priority #1)
                const tempBoard = this.board.map(r => [...r]);
                tempBoard[move.to.row][move.to.col] = tempBoard[move.from.row][move.from.col];
                tempBoard[move.from.row][move.from.col] = null;

                // Handle promotion in simulation
                if (tempBoard[move.to.row][move.to.col].toLowerCase() === 'p') {
                    if ((this.aiColor === 'white' && move.to.row === 0) || (this.aiColor === 'black' && move.to.row === 7)) {
                        tempBoard[move.to.row][move.to.col] = this.aiColor === 'white' ? 'Q' : 'q';
                    }
                }

                if (this.isCheckmate(opponentColor, tempBoard)) {
                    console.log("Found checkmate!");
                    this.executeMove(move.from, move.to);
                    this.switchTurn();
                    this.renderBoard();
                    return;
                }

                // 2. Calculate Score
                const target = this.board[move.to.row][move.to.col];
                let score = getPieceValue(target);

                // Bonus for check
                if (this.isKingInCheck(opponentColor, tempBoard)) {
                    score += 0.5;
                }

                // Tiny bonus for advancing pawns or controlling center
                if (move.to.row >= 3 && move.to.row <= 4 && move.to.col >= 3 && move.to.col <= 4) score += 0.1;

                if (score > maxScore) {
                    maxScore = score;
                    bestMove = move;
                }
            }

            if (bestMove) {
                console.log(`AI moving from ${bestMove.from.row},${bestMove.from.col} to ${bestMove.to.row},${bestMove.to.col}`);
                this.executeMove(bestMove.from, bestMove.to);
                this.switchTurn();
                this.renderBoard();
            }
        } catch (error) {
            console.error("AI Error:", error);
        }
    }

    isCheckmate(color, board) {
        if (!this.isKingInCheck(color, board)) return false;

        // Check if any move can escape check
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (board[r][c] && this.getPieceColor(board[r][c]) === color) {
                    if (this.getValidMoves(r, c, board).length > 0) return false;
                }
            }
        }
        return true;
    }

    updateUI() {
        this.turnText.textContent = this.turn === 'white' ? "White's Turn" : "Black's Turn";
        this.turnDot.style.backgroundColor = this.turn === 'white' ? '#fff' : '#000';
        this.turnDot.style.border = this.turn === 'black' ? '1px solid #fff' : 'none';
    }

    updateCapturedUI() {
        this.capturedWhiteEl.innerHTML = this.capturedWhite.map(p => PIECES.white[this.getPieceName(p)]).join('');
        this.capturedBlackEl.innerHTML = this.capturedBlack.map(p => PIECES.black[this.getPieceName(p)]).join('');
    }

    getPieceName(code) {
        const map = { 'p': 'pawn', 'r': 'rook', 'n': 'knight', 'b': 'bishop', 'q': 'queen', 'k': 'king' };
        return map[code.toLowerCase()];
    }

    checkGameStatus() {
        // Check for checkmate or stalemate
        let hasValidMoves = false;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (this.board[r][c] && this.getPieceColor(this.board[r][c]) === this.turn) {
                    if (this.getValidMoves(r, c, this.board).length > 0) {
                        hasValidMoves = true;
                        break;
                    }
                }
            }
            if (hasValidMoves) break;
        }

        const inCheck = this.isKingInCheck(this.turn, this.board);

        if (!hasValidMoves) {
            this.isGameOver = true;
            if (inCheck) {
                this.statusMessage.textContent = `Checkmate! ${this.turn === 'white' ? 'Black' : 'White'} wins!`;
            } else {
                this.statusMessage.textContent = "Stalemate! Draw.";
            }
        } else if (inCheck) {
            this.statusMessage.textContent = "Check!";
        } else {
            this.statusMessage.textContent = "";
        }
    }

    isKingInCheck(color, board) {
        // Find King
        let kingPos;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board[r][c];
                if (p && p.toLowerCase() === 'k' && this.getPieceColor(p) === color) {
                    kingPos = { row: r, col: c };
                    break;
                }
            }
        }

        // Check if any enemy piece can attack kingPos
        const enemyColor = color === 'white' ? 'black' : 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board[r][c];
                if (p && this.getPieceColor(p) === enemyColor) {
                    if (this.canPieceAttack(r, c, kingPos.row, kingPos.col, board)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}

let currentGame = null;

document.getElementById('reset-btn').addEventListener('click', () => {
    // Return to menu on reset or just restart? 
    // Let's just restart current mode for now, or maybe show menu?
    // Let's show menu for better UX
    document.getElementById('main-menu').style.display = 'flex';
    document.getElementById('app-container').style.display = 'none';
    currentGame = null;
});

// Menu Handlers
document.getElementById('btn-human').addEventListener('click', () => {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    currentGame = new ChessGame('human');
});

document.getElementById('btn-ai-white').addEventListener('click', () => {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    currentGame = new ChessGame('ai', 'white');
});

document.getElementById('btn-ai-black').addEventListener('click', () => {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    currentGame = new ChessGame('ai', 'black');
});
