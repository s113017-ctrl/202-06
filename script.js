const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 遊戲設定
canvas.width = 800;
canvas.height = 400;

const paddleWidth = 10, paddleHeight = 10, paddleRadius = 15;
const ballRadius = 7;
const serveSpeedMultiplier = 1.5; // 發球時速度加成

// 遊戲物件
let player = {
    x: 30,
    y: canvas.height / 2,
    width: paddleWidth,
    height: paddleHeight,
    radius: paddleRadius,
    score: 0,
    sets: 0
};

let ai = {
    x: canvas.width - 30 - paddleWidth,
    y: canvas.height / 2,
    width: paddleWidth,
    height: paddleHeight,
    radius: paddleRadius,
    score: 0,
    sets: 0
};

let ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: ballRadius,
    speed: 5,
    velocityX: 5,
    velocityY: 5
};

let serving = true;
let gameOver = false;
let winner = null;
let playerWon = false;
let confettiParticles = [];
let isDragging = false;
let backgroundHue = 0;
let ballHue = 0;

// 繪製球拍
function drawPaddle(x, y, width, height, radius) {
    ctx.fillStyle = '#0095DD'; // 改成藍色
    ctx.beginPath();
    ctx.arc(x + width / 2, y, radius, 0, Math.PI * 2, false);
    ctx.fill();
    ctx.fillRect(x, y + radius, width, height);
}

// 繪製球
function drawBall(x, y, radius) {
    ctx.fillStyle = `hsl(${ballHue}, 100%, 75%)`; // 改成超彩色
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2, false);
    ctx.fill();
}

// 繪製分隔線
function drawNet() {
    ctx.beginPath();
    ctx.setLineDash([10, 10]);
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.strokeStyle = '#FFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
}

// 繪製分數
function drawScore() {
    ctx.fillStyle = '#FFF';
    ctx.textAlign = 'center';

    // 繪製當前分數
    ctx.font = '700 60px Gaegu';
    ctx.fillText(player.score, canvas.width / 4, 80);
    ctx.fillText(ai.score, 3 * canvas.width / 4, 80);

    // 繪製局數
    ctx.font = '30px Gaegu';
    ctx.fillText(`局數: ${player.sets}`, canvas.width / 4, 120);
    ctx.fillText(`局數: ${ai.sets}`, 3 * canvas.width / 4, 120);
    ctx.textAlign = 'start';
}

// 遊戲重置或發球
function resetBall(isServe) {
    serving = true;
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    
    let direction = (Math.random() > 0.5) ? 1 : -1;
    ball.velocityX = ball.speed * direction;
    ball.velocityY = ball.speed * (Math.random() * 2 - 1);
    
    if (isServe) {
        ball.velocityX *= serveSpeedMultiplier;
        ball.velocityY *= serveSpeedMultiplier;
    }
}

// --- 控制事件監聽 ---
canvas.addEventListener('mousedown', () => {
    isDragging = true;
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

canvas.addEventListener('mouseleave', () => { // 防止滑鼠移出畫布還在拖曳
    isDragging = false;
});

canvas.addEventListener('mousemove', (evt) => {
    if (isDragging) {
        let rect = canvas.getBoundingClientRect();
        let newX = evt.clientX - rect.left - (player.width / 2);
        let newY = evt.clientY - rect.top;

        // Y軸邊界限制
        if (newY - player.radius < 0) {
            newY = player.radius;
        }
        if (newY + player.radius > canvas.height) {
            newY = canvas.height - player.radius;
        }

        // X軸邊界限制 (左半場)
        if (newX < 0) {
            newX = 0;
        }
        if (newX + player.width > canvas.width / 2) {
            newX = canvas.width / 2 - player.width;
        }

        player.x = newX;
        player.y = newY;
    }
});

window.addEventListener('keydown', (evt) => {
    if (evt.code === 'Space' && serving && !gameOver) {
        serving = false;
    }
});

canvas.addEventListener('click', () => {
    if (gameOver) {
        document.location.reload();
    }
});

// 碰撞檢測
function collision(b, p) {
    let paddleTop = p.y - p.radius;
    let paddleBottom = p.y + p.radius;
    let paddleLeft = p.x;
    let paddleRight = p.x + p.width;

    let ballTop = b.y - b.radius;
    let ballBottom = b.y + b.radius;
    let ballLeft = b.x - b.radius;
    let ballRight = b.x + b.radius;

    return ballRight > paddleLeft && ballLeft < paddleRight && ballBottom > paddleTop && ballTop < paddleBottom;
}

// 更新遊戲邏輯
function update() {
    if (gameOver) return;

    if (!serving) {
        ball.x += ball.velocityX;
        ball.y += ball.velocityY;
    }

    ai.y += (ball.y - (ai.y + ai.radius / 2)) * 0.1;

    if (ball.y + ball.radius > canvas.height || ball.y - ball.radius < 0) {
        ball.velocityY = -ball.velocityY;
    }

    let p = (ball.x < canvas.width / 2) ? player : ai;
    if (collision(ball, p)) {
        let collidePoint = (ball.y - p.y) / p.radius;
        let angleRad = (Math.PI / 4) * collidePoint;
        let direction = (ball.x < canvas.width / 2) ? 1 : -1;
        ball.velocityX = direction * ball.speed * Math.cos(angleRad);
        ball.velocityY = ball.speed * Math.sin(angleRad);
    }

    // 得分
    if (ball.x - ball.radius < 0) {
        ai.score++;
        resetBall(false);
    } else if (ball.x + ball.radius > canvas.width) {
        player.score++;
        resetBall(false);
    }

    // 檢查局數勝負 (5分制)
    if (player.score >= 5 || ai.score >= 5) {
        if (player.score >= 5) {
            player.sets++;
        } else {
            ai.sets++;
        }
        player.score = 0;
        ai.score = 0;
        checkMatchWinner();
    }
}

// 檢查最終勝負
function checkMatchWinner() {
    if (player.sets >= 2) {
        winner = "玩家";
        playerWon = true;
        createConfetti();
        gameOver = true;
    } else if (ai.sets >= 2) {
        winner = "機器人";
        gameOver = true;
    }
}

// --- 慶祝動畫功能 ---
function createConfetti() {
    const confettiCount = 100;
    const colors = ['#f00', '#0f0', '#00f', '#ff0', '#f0f', '#0ff'];
    for (let i = 0; i < confettiCount; i++) {
        confettiParticles.push({
            x: canvas.width * 0.75, // 從女孩的手的位置發出
            y: canvas.height * 0.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 5 + 3,
            velocityX: (Math.random() - 0.5) * 10,
            velocityY: (Math.random() - 0.5) * 10 - 5, // 向上噴射
            lifespan: 120
        });
    }
}

function updateAndDrawConfetti() {
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        let p = confettiParticles[i];
        p.x += p.velocityX;
        p.y += p.velocityY;
        p.velocityY += 0.1; // 重力
        p.lifespan--;

        if (p.lifespan <= 0) {
            confettiParticles.splice(i, 1);
        } else {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.lifespan / 120;
            ctx.fillRect(p.x, p.y, p.size, p.size);
            ctx.globalAlpha = 1.0;
        }
    }
}

function drawCelebrationGirl() {
    const x = canvas.width * 0.75;
    const y = canvas.height * 0.6;
    
    // 頭
    ctx.strokeStyle = '#FFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 40, 20, 0, Math.PI * 2);
    ctx.stroke();

    // 身體
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x, y + 30);
    ctx.stroke();

    // 手臂 (拉彩帶的手)
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 30, y - 20); // 左手
    ctx.moveTo(x, y - 20); // 彩帶從這裡發出
    ctx.lineTo(x, canvas.height * 0.5); // 右手
    ctx.stroke();

    // 腿
    ctx.beginPath();
    ctx.moveTo(x, y + 30);
    ctx.lineTo(x - 20, y + 70);
    ctx.moveTo(x, y + 30);
    ctx.lineTo(x + 20, y + 70);
    ctx.stroke();
}

// 繪製遊戲結束畫面
function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFF';
    ctx.textAlign = 'center';

    if (playerWon) {
        drawCelebrationGirl();
        ctx.font = '700 60px Gaegu';
        ctx.fillText("恭喜獲勝！", canvas.width / 2, canvas.height / 2 - 40);
    } else {
        ctx.font = '700 60px Gaegu';
        ctx.fillText("遊戲結束", canvas.width / 2, canvas.height / 2 - 40);
        ctx.font = '35px Gaegu';
        ctx.fillText(`${winner} 獲勝！`, canvas.width / 2, canvas.height / 2 + 20);
    }

    ctx.font = '25px Gaegu';
    ctx.fillText("點擊以重新開始", canvas.width / 2, canvas.height / 2 + 70);
    ctx.textAlign = 'start';
}

// 遊戲主循環
function gameLoop() {
    // 動態彩色背景
    backgroundHue = (backgroundHue + 0.5) % 360;
    ballHue = (ballHue + 5) % 360; // 球的顏色變化更快
    ctx.fillStyle = `hsl(${backgroundHue}, 100%, 10%)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!gameOver) {
        drawNet();
        drawScore();
        drawPaddle(player.x, player.y, player.width, player.height, player.radius);
        drawPaddle(ai.x, ai.y, ai.width, ai.height, ai.radius);
        
        if (serving) {
            ctx.fillStyle = '#FFF';
            ctx.font = '700 35px Gaegu';
            ctx.textAlign = 'center';
            ctx.fillText("按空白鍵發球", canvas.width / 2, canvas.height / 2);
            ctx.textAlign = 'start';
        } else {
            drawBall(ball.x, ball.y, ball.radius);
        }
        update();
    }

    if (playerWon) {
        updateAndDrawConfetti();
    }

    if (gameOver) {
        drawGameOver();
    }

    requestAnimationFrame(gameLoop);
}

// 啟動遊戲
resetBall(true);
gameLoop();
