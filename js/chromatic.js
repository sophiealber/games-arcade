/* ============================================
   CHROMATIC — Shift your color. Only matching things are real.
   ============================================ */
window.GameChromatic = {
  create(container) {
    const SIZE = Math.min(500, window.innerWidth - 60);
    const W = SIZE, H = SIZE;

    container.innerHTML = `
      <div class="game-hud" style="max-width:${W}px">
        <div><span class="label">Score</span><br><span class="score" id="chrom-score">0</span></div>
        <div style="text-align:center"><span class="label">Color</span><br><span class="score" id="chrom-color" style="font-size:1.5rem">●</span></div>
        <div style="text-align:right"><span class="label">Best</span><br><span class="best" id="chrom-best">0</span></div>
      </div>
      <div class="game-canvas-wrap" style="width:${W}px;height:${H}px">
        <canvas class="game-canvas" id="chrom-canvas" width="${W}" height="${H}"></canvas>
        <div class="game-overlay" id="chrom-overlay">
          <h3>CHROMATIC</h3>
          <p>You shift through colors. Collect orbs that match your color. Avoid orbs that don't — they're hazards. Press Space or tap to shift.</p>
          <button class="game-btn game-btn-purple" id="chrom-start">Play</button>
        </div>
      </div>
      <p class="game-instructions">Arrow keys / WASD to move. Space / tap right side to shift color. Collect matching orbs. Avoid mismatches.</p>
    `;

    const canvas = document.getElementById('chrom-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('chrom-overlay');
    const scoreEl = document.getElementById('chrom-score');
    const colorEl = document.getElementById('chrom-color');
    const bestEl = document.getElementById('chrom-best');
    const startBtn = document.getElementById('chrom-start');

    let best = parseInt(localStorage.getItem('chrom-best') || '0');
    bestEl.textContent = best;

    const COLORS = [
      { name: 'Cyan', hue: 180, hex: '#00e5ff' },
      { name: 'Pink', hue: 330, hex: '#ff0080' },
      { name: 'Purple', hue: 270, hex: '#9d4edd' },
      { name: 'Lime', hue: 100, hex: '#39ff14' },
      { name: 'Gold', hue: 45, hex: '#ffcc00' },
    ];

    let running = false, raf = 0;
    let player = { x: W / 2, y: H / 2, r: 14, colorIdx: 0, vx: 0, vy: 0 };
    let orbs = [];
    let score = 0;
    let time = 0;
    let keys = {};
    let shiftCooldown = 0;
    let screenFlash = 0;
    let screenFlashColor = '';
    let trails = [];

    function spawnOrb() {
      const colorIdx = Math.floor(Math.random() * COLORS.length);
      const margin = 30;
      orbs.push({
        x: margin + Math.random() * (W - margin * 2),
        y: margin + Math.random() * (H - margin * 2),
        r: 8 + Math.random() * 6,
        colorIdx,
        pulse: Math.random() * Math.PI * 2,
        life: 1,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
      });
    }

    function shiftColor() {
      if (shiftCooldown > 0) return;
      player.colorIdx = (player.colorIdx + 1) % COLORS.length;
      shiftCooldown = 15;
      screenFlash = 8;
      screenFlashColor = COLORS[player.colorIdx].hex;
      colorEl.style.color = COLORS[player.colorIdx].hex;
      colorEl.textContent = '●';
    }

    function update() {
      time++;
      if (shiftCooldown > 0) shiftCooldown--;
      if (screenFlash > 0) screenFlash--;

      // Player movement
      const speed = 3.5;
      let ax = 0, ay = 0;
      if (keys['ArrowLeft'] || keys['a']) ax -= 1;
      if (keys['ArrowRight'] || keys['d']) ax += 1;
      if (keys['ArrowUp'] || keys['w']) ay -= 1;
      if (keys['ArrowDown'] || keys['s']) ay += 1;
      if (ax && ay) { ax *= 0.707; ay *= 0.707; }
      player.vx += ax * 0.5;
      player.vy += ay * 0.5;
      player.vx *= 0.88;
      player.vy *= 0.88;
      player.x += player.vx * speed;
      player.y += player.vy * speed;
      player.x = Math.max(player.r, Math.min(W - player.r, player.x));
      player.y = Math.max(player.r, Math.min(H - player.r, player.y));

      // Trail
      if (time % 2 === 0) {
        trails.push({ x: player.x, y: player.y, r: player.r * 0.6, alpha: 0.4, color: COLORS[player.colorIdx].hex });
      }
      for (let i = trails.length - 1; i >= 0; i--) {
        trails[i].alpha -= 0.02;
        trails[i].r *= 0.97;
        if (trails[i].alpha <= 0) trails.splice(i, 1);
      }

      // Spawn orbs
      const maxOrbs = Math.min(20, 8 + Math.floor(time / 300));
      if (time % 40 === 0 && orbs.length < maxOrbs) spawnOrb();

      // Update orbs
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        o.pulse += 0.04;
        o.x += o.vx;
        o.y += o.vy;

        // Bounce off walls
        if (o.x < o.r || o.x > W - o.r) o.vx *= -1;
        if (o.y < o.r || o.y > H - o.r) o.vy *= -1;

        // Collision with player
        const dx = player.x - o.x, dy = player.y - o.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < player.r + o.r) {
          if (o.colorIdx === player.colorIdx) {
            // Match! Collect
            score += 10;
            scoreEl.textContent = score;
            screenFlash = 4;
            screenFlashColor = COLORS[o.colorIdx].hex;
            orbs.splice(i, 1);
          } else {
            // Mismatch! Damage
            score -= 5;
            if (score < 0) score = 0;
            scoreEl.textContent = score;
            // Push player away
            const pushForce = 8;
            player.vx -= (dx / dist) * pushForce * 0.3;
            player.vy -= (dy / dist) * pushForce * 0.3;
            screenFlash = 6;
            screenFlashColor = '#ff0040';
            orbs.splice(i, 1);
            // Game over if hit too many wrong
            if (score === 0 && time > 200) {
              running = false;
              if (score > best) {
                best = score;
                localStorage.setItem('chrom-best', best);
                bestEl.textContent = best;
              }
              endGame();
              return;
            }
          }
        }
      }

      // Win condition: reach 200 points
      if (score >= 200) {
        running = false;
        if (score > best) {
          best = score;
          localStorage.setItem('chrom-best', best);
          bestEl.textContent = best;
        }
        overlay.querySelector('h3').textContent = 'TRANSCENDED';
        overlay.querySelector('p').textContent = `Score: ${score}. You mastered the spectrum.`;
        startBtn.textContent = 'Play Again';
        overlay.style.display = 'flex';
      }
    }

    function endGame() {
      overlay.querySelector('h3').textContent = 'FADED';
      overlay.querySelector('p').textContent = `Score: ${score}. The colors overwhelmed you.`;
      startBtn.textContent = 'Try Again';
      overlay.style.display = 'flex';
      if (score > best) {
        best = score;
        localStorage.setItem('chrom-best', best);
        bestEl.textContent = best;
      }
    }

    function draw() {
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, W, H);

      // Screen flash
      if (screenFlash > 0) {
        ctx.fillStyle = screenFlashColor + '15';
        ctx.fillRect(0, 0, W, H);
      }

      // Color atmosphere - subtle background tint
      const pc = COLORS[player.colorIdx];
      const atmoGrad = ctx.createRadialGradient(player.x, player.y, 0, player.x, player.y, 200);
      atmoGrad.addColorStop(0, `hsla(${pc.hue},80%,50%,0.06)`);
      atmoGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = atmoGrad;
      ctx.fillRect(0, 0, W, H);

      // Trails
      for (const t of trails) {
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fillStyle = t.color + Math.floor(t.alpha * 255).toString(16).padStart(2, '0');
        ctx.fill();
      }

      // Orbs
      for (const o of orbs) {
        const oc = COLORS[o.colorIdx];
        const isMatch = o.colorIdx === player.colorIdx;
        const wobble = 1 + Math.sin(o.pulse) * 0.1;

        // Ghost non-matching orbs
        const alpha = isMatch ? 0.9 : 0.2;
        const r = o.r * wobble;

        // Glow for matching
        if (isMatch) {
          const glow = ctx.createRadialGradient(o.x, o.y, r * 0.5, o.x, o.y, r * 3);
          glow.addColorStop(0, `hsla(${oc.hue},90%,60%,0.2)`);
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(o.x, o.y, r * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${oc.hue},80%,55%,${alpha})`;
        ctx.fill();

        if (!isMatch) {
          // Danger indicator - X pattern
          ctx.strokeStyle = `hsla(${oc.hue},60%,40%,0.15)`;
          ctx.lineWidth = 1.5;
          const s = r * 0.5;
          ctx.beginPath();
          ctx.moveTo(o.x - s, o.y - s); ctx.lineTo(o.x + s, o.y + s);
          ctx.moveTo(o.x + s, o.y - s); ctx.lineTo(o.x - s, o.y + s);
          ctx.stroke();
        }
      }

      // Player
      const pr = player.r;
      // Outer glow
      const pGlow = ctx.createRadialGradient(player.x, player.y, pr * 0.3, player.x, player.y, pr * 3);
      pGlow.addColorStop(0, `hsla(${pc.hue},90%,60%,0.3)`);
      pGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(player.x, player.y, pr * 3, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.beginPath();
      ctx.arc(player.x, player.y, pr, 0, Math.PI * 2);
      ctx.fillStyle = pc.hex;
      ctx.fill();

      // Inner highlight
      ctx.beginPath();
      ctx.arc(player.x - pr * 0.2, player.y - pr * 0.2, pr * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fill();

      // Shift cooldown indicator
      if (shiftCooldown > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x, player.y, pr + 4, 0, Math.PI * 2 * (1 - shiftCooldown / 15));
        ctx.stroke();
      }
    }

    function loop() {
      if (!running) return;
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      player = { x: W / 2, y: H / 2, r: 14, colorIdx: 0, vx: 0, vy: 0 };
      orbs = [];
      trails = [];
      score = 0;
      time = 0;
      shiftCooldown = 0;
      scoreEl.textContent = '0';
      colorEl.style.color = COLORS[0].hex;
      for (let i = 0; i < 8; i++) spawnOrb();
      overlay.style.display = 'none';
      running = true;
      loop();
    }

    // Keyboard
    function onKeyDown(e) {
      keys[e.key] = true;
      if (e.key === ' ') { e.preventDefault(); shiftColor(); }
    }
    function onKeyUp(e) { keys[e.key] = false; }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // Touch - tap right half to shift, drag left half to move
    let touchId = null;
    let touchStart = null;
    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const tx = touch.clientX - rect.left;
      if (tx > W * 0.6) {
        shiftColor();
      } else {
        touchId = touch.identifier;
        touchStart = { x: touch.clientX, y: touch.clientY };
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const touch of e.touches) {
        if (touch.identifier === touchId && touchStart) {
          const dx = touch.clientX - touchStart.x;
          const dy = touch.clientY - touchStart.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len > 5) {
            player.vx = dx / len;
            player.vy = dy / len;
          }
          touchStart = { x: touch.clientX, y: touch.clientY };
        }
      }
    }, { passive: false });
    canvas.addEventListener('touchend', e => {
      e.preventDefault();
      touchId = null;
      touchStart = null;
    }, { passive: false });

    startBtn.addEventListener('click', start);

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    return {
      destroy() {
        running = false;
        cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('keyup', onKeyUp);
      }
    };
  }
};
