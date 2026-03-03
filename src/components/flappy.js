import { getUser } from '../utils/auth.js';
import { apiGetFlappyLeaderboard, apiSaveFlappyScore } from '../utils/api.js';

export function createFlappyWidget() {
    return `
    <div class="card animate-fade-in-up stagger-2" style="padding:0;overflow:hidden;position:relative;height:200px;background:#0f172a;display:flex;flex-direction:column;box-shadow:inset 0 0 20px rgba(0,0,0,0.5);">
      <canvas id="flappy-canvas" width="400" height="200" style="width:100%;height:100%;display:block;cursor:pointer;"></canvas>
      <div id="flappy-overlay" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.8);flex-direction:column;pointer-events:none;z-index:2;">
        <h3 style="color:var(--accent-primary);margin:0 0 8px 0;font-size:18px;"><i class="fas fa-gamepad"></i> Flappy CUET</h3>
        <p style="color:var(--text-tertiary);font-size:12px;margin:0 0 16px 0;">Click/Tap to jump. Dodge the pipes!</p>
        <button id="flappy-start" class="btn btn-primary btn-sm" style="pointer-events:all;position:relative;z-index:3;">Play Now</button>
      </div>
      <div id="flappy-leaderboard" style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,0.95);flex-direction:column;pointer-events:none;z-index:2;padding:16px;">
          <!-- Leaderboard content -->
      </div>
      <div id="flappy-score-display" style="position:absolute;top:8px;right:12px;font-size:20px;font-weight:bold;color:white;display:none;pointer-events:none;text-shadow: 0 2px 4px rgba(0,0,0,0.5);">0</div>
    </div>
  `;
}

export function initFlappyBird() {
    const canvas = document.getElementById('flappy-canvas');
    const overlay = document.getElementById('flappy-overlay');
    const btnStart = document.getElementById('flappy-start');
    const scoreDisplay = document.getElementById('flappy-score-display');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let frameId = null;
    let isPlaying = false;

    let score = 0;
    let bird = { x: 50, y: canvas.height / 2, velocity: 0, gravity: 0.08, jump: -2.0, radius: 12 };
    let pipes = [];
    let frameCount = 0;
    let pipeWidth = 45;
    let pipeGap = 90;
    let pipeSpeed = 1.2; // Refined speed

    async function saveScore(newScore) {
        if (newScore === 0) return false;

        const user = getUser();
        let rollStr = 'Guest';
        if (user && user.email) {
            const match = user.email.match(/^u?(\d{7})@/);
            if (match) rollStr = match[1];
            else if (user.name) {
                const nameParts = user.name.split(' ');
                rollStr = nameParts[nameParts.length - 1]; // Try getting roll from end of name
            }
        }

        try {
            const res = await apiSaveFlappyScore(newScore, rollStr);
            return res.success;
        } catch (err) {
            console.error("Failed to save score:", err);
            return false;
        }
    }

    function resetGame() {
        bird = { x: 50, y: canvas.height / 2, velocity: 0, gravity: 0.08, jump: -2.0, radius: 12 };
        pipes = [];
        score = 0;
        frameCount = 0;
        scoreDisplay.textContent = '0';
    }

    function drawBird() {
        if (!isPlaying && frameCount === 0) return; // Don't draw if not started
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, bird.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15'; // yellow CUET bird
        ctx.fill();
        ctx.closePath();

        // eye
        ctx.beginPath();
        ctx.arc(bird.x + 4, bird.y - 4, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.closePath();
        // pupil
        ctx.beginPath();
        ctx.arc(bird.x + 5, bird.y - 4, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'black';
        ctx.fill();
        ctx.closePath();
    }

    function drawPipes() {
        pipes.forEach(p => {
            const gradRight = ctx.createLinearGradient(p.x, 0, p.x + pipeWidth, 0);
            gradRight.addColorStop(0, '#10b981');
            gradRight.addColorStop(1, '#059669');
            ctx.fillStyle = gradRight;

            // Top pipe
            ctx.fillRect(p.x, 0, pipeWidth, p.top);
            // Bottom pipe
            ctx.fillRect(p.x, canvas.height - p.bottom, pipeWidth, p.bottom);

            // Pipe caps
            ctx.fillStyle = '#059669';
            ctx.fillRect(p.x - 2, p.top - 10, pipeWidth + 4, 10);
            ctx.fillRect(p.x - 2, canvas.height - p.bottom, pipeWidth + 4, 10);
        });
    }

    function update() {
        if (!isPlaying) return;

        bird.velocity += bird.gravity;
        bird.y += bird.velocity;

        // Safety bound check
        const h = canvas.height > 0 ? canvas.height : 200;

        if (frameCount % 110 === 0) { // Adjusted spawning for 1.2 speed
            let topHeight = Math.random() * (h - pipeGap - 60) + 30;
            let bottomHeight = h - topHeight - pipeGap;
            pipes.push({ x: canvas.width, top: topHeight, bottom: bottomHeight, passed: false });
        }

        for (let i = 0; i < pipes.length; i++) {
            let p = pipes[i];
            p.x -= pipeSpeed;

            // collision
            if (bird.x + bird.radius - 2 > p.x && bird.x - bird.radius + 2 < p.x + pipeWidth) {
                if (bird.y - bird.radius + 2 < p.top || bird.y + bird.radius - 2 > h - p.bottom) {
                    gameOver();
                    return;
                }
            }

            if (p.x + pipeWidth < bird.x && !p.passed) {
                score++;
                scoreDisplay.textContent = score;
                p.passed = true;
            }
        }

        if (bird.y + bird.radius >= h || bird.y - bird.radius <= 0) {
            gameOver();
            return;
        }

        if (pipes.length > 0 && pipes[0].x < -pipeWidth) {
            pipes.shift();
        }

        frameCount++;
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawPipes();
        drawBird();
    }

    function loop() {
        update();
        draw();
        if (isPlaying) {
            frameId = requestAnimationFrame(loop);
        }
    }

    async function gameOver() {
        isPlaying = false;
        cancelAnimationFrame(frameId);

        scoreDisplay.style.display = 'none';

        const leaderboardEl = document.getElementById('flappy-leaderboard');
        if (leaderboardEl) {
            leaderboardEl.style.display = 'flex';
            leaderboardEl.style.pointerEvents = 'auto';
            leaderboardEl.innerHTML = `
                <h3 style="color:var(--danger);margin:0 0 4px 0;font-size:24px;">Game Over</h3>
                <p style="color:white;font-size:16px;margin:0 0 12px 0;">Score: ${score}</p>
                <div style="font-size:12px;color:var(--warning);margin-bottom:8px;"><i class="fas fa-spinner fa-spin"></i> Syncing Leaderboard...</div>
            `;
        }

        await saveScore(score);

        let lbHtml = '';
        try {
            const res = await apiGetFlappyLeaderboard();
            if (res.success && res.leaderboard && res.leaderboard.length > 0) {
                const lb = res.leaderboard;
                lbHtml = `
                <div style="background:rgba(0,0,0,0.5);border-radius:8px;padding:8px;margin-bottom:8px;width:100%;max-width:200px;max-height:100px;overflow-y:auto;pointer-events:all;">
                    <div style="font-size:10px;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:4px;text-align:center;">Global Top Scores</div>
                    ${lb.map((entry, idx) => `
                        <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;color:${idx === 0 ? 'var(--warning)' : 'white'};">
                            <span>#${idx + 1} ${entry.roll}</span>
                            <span style="font-weight:bold">${entry.score}</span>
                        </div>
                    `).join('')}
                </div>`;
            } else {
                lbHtml = `<div style="font-size:12px;color:var(--text-tertiary);margin-bottom:8px;">No scores yet.</div>`;
            }
        } catch (err) {
            lbHtml = `<div style="font-size:12px;color:var(--danger);margin-bottom:8px;">Failed to load.</div>`;
        }

        if (leaderboardEl) {
            leaderboardEl.innerHTML = `
                <h3 style="color:var(--danger);margin:0 0 2px 0;font-size:20px;">Game Over</h3>
                <p style="color:white;font-size:14px;margin:0 0 6px 0;">Score: ${score}</p>
                ${lbHtml}
                <button id="flappy-restart" class="btn btn-primary btn-sm" style="pointer-events:all;z-index:3;padding:4px 12px;font-size:12px;">Play Again</button>
            `;
            const restartBtn = document.getElementById('flappy-restart');
            if (restartBtn) restartBtn.addEventListener('click', startGame);
        }
    }

    function startGame() {
        // Initial sizing check
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0) {
            canvas.width = rect.width;
            canvas.height = rect.height > 50 ? rect.height : 200;
        }

        resetGame();
        overlay.style.display = 'none';
        const leaderboardEl = document.getElementById('flappy-leaderboard');
        if (leaderboardEl) leaderboardEl.style.display = 'none';

        scoreDisplay.style.display = 'block';

        isPlaying = true;
        bird.velocity = bird.jump; // Instantly jump up so user can react
        loop();
    }

    if (btnStart) btnStart.addEventListener('click', startGame);

    const jump = (e) => {
        if (isPlaying && e.target === canvas) {
            e.preventDefault(); // prevent scrolling
            bird.velocity = bird.jump;
        }
    };

    canvas.addEventListener('mousedown', jump);
    canvas.addEventListener('touchstart', jump, { passive: false });

    window.addEventListener('hashchange', () => {
        isPlaying = false;
        cancelAnimationFrame(frameId);
    }, { once: true });
}
