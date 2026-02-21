/* ============================================
   GRAVITY PAINTER — Flip gravity, paint with physics
   ============================================ */
window.GameGravity = {
  create(container) {
    const SIZE = Math.min(500, window.innerWidth - 60);
    const W = SIZE, H = SIZE;

    container.innerHTML = `
      <div class="game-hud" style="max-width:${W}px">
        <div><span class="label">Coverage</span><br><span class="score" id="grav-coverage">0%</span></div>
        <div style="text-align:center"><span class="label">Drops</span><br><span class="score" id="grav-drops" style="color:var(--lime)">0</span></div>
        <div style="text-align:right"><span class="label">Best</span><br><span class="best" id="grav-best">0%</span></div>
      </div>
      <div class="game-canvas-wrap" style="width:${W}px;height:${H}px">
        <canvas class="game-canvas" id="grav-canvas" width="${W}" height="${H}"></canvas>
        <div class="game-overlay" id="grav-overlay">
          <h3>GRAVITY PAINTER</h3>
          <p>Paint drops fall with gravity. Click/tap the edges to flip gravity direction. Paint as much canvas as you can with limited drops.</p>
          <button class="game-btn game-btn-lime" id="grav-start">Paint</button>
        </div>
      </div>
      <p class="game-instructions">Click/tap edges to set gravity direction (up/down/left/right). Drops paint trails as they fall. 30 drops — maximize coverage.</p>
    `;

    const canvas = document.getElementById('grav-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('grav-overlay');
    const coverageEl = document.getElementById('grav-coverage');
    const dropsEl = document.getElementById('grav-drops');
    const bestEl = document.getElementById('grav-best');
    const startBtn = document.getElementById('grav-start');

    let best = parseInt(localStorage.getItem('grav-best') || '0');
    bestEl.textContent = best + '%';

    // Paint layer (off-screen)
    const paintCanvas = document.createElement('canvas');
    paintCanvas.width = W;
    paintCanvas.height = H;
    const paintCtx = paintCanvas.getContext('2d');

    let running = false, raf = 0;
    let gravity = { x: 0, y: 0.3 }; // Default: down
    let drops = [];
    let dropsUsed = 0;
    const MAX_DROPS = 30;
    let spawnTimer = 0;
    let time = 0;
    let hueOffset = 0;

    function spawnDrop() {
      if (dropsUsed >= MAX_DROPS) return;
      dropsUsed++;
      dropsEl.textContent = `${MAX_DROPS - dropsUsed}`;

      // Spawn from the opposite side of gravity
      let x, y;
      if (gravity.y > 0) { x = Math.random() * W; y = -5; }        // gravity down -> spawn top
      else if (gravity.y < 0) { x = Math.random() * W; y = H + 5; } // gravity up -> spawn bottom
      else if (gravity.x > 0) { x = -5; y = Math.random() * H; }    // gravity right -> spawn left
      else { x = W + 5; y = Math.random() * H; }                     // gravity left -> spawn right

      const hue = (hueOffset + dropsUsed * 25) % 360;

      drops.push({
        x, y,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        r: 4 + Math.random() * 4,
        hue,
        trail: [],
        alive: true,
        bounces: 0,
      });
    }

    function setGravity(dir) {
      const strength = 0.3;
      switch (dir) {
        case 'down':  gravity = { x: 0, y: strength }; break;
        case 'up':    gravity = { x: 0, y: -strength }; break;
        case 'right': gravity = { x: strength, y: 0 }; break;
        case 'left':  gravity = { x: -strength, y: 0 }; break;
      }
    }

    function getCoverage() {
      const data = paintCtx.getImageData(0, 0, W, H).data;
      let painted = 0;
      // Sample every 4th pixel for performance
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] > 10) painted++;
      }
      return Math.round((painted / (data.length / 16)) * 100);
    }

    function update() {
      time++;

      // Auto-spawn drops
      spawnTimer++;
      if (spawnTimer >= 30 && dropsUsed < MAX_DROPS) {
        spawnDrop();
        spawnTimer = 0;
      }

      for (const d of drops) {
        if (!d.alive) continue;

        // Apply gravity
        d.vx += gravity.x;
        d.vy += gravity.y;

        // Friction
        d.vx *= 0.995;
        d.vy *= 0.995;

        d.x += d.vx;
        d.y += d.vy;

        // Paint trail
        paintCtx.beginPath();
        paintCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        paintCtx.fillStyle = `hsla(${d.hue},85%,55%,0.6)`;
        paintCtx.fill();

        // Bounce off walls
        if (d.x < d.r) { d.x = d.r; d.vx = Math.abs(d.vx) * 0.7; d.bounces++; }
        if (d.x > W - d.r) { d.x = W - d.r; d.vx = -Math.abs(d.vx) * 0.7; d.bounces++; }
        if (d.y < d.r) { d.y = d.r; d.vy = Math.abs(d.vy) * 0.7; d.bounces++; }
        if (d.y > H - d.r) { d.y = H - d.r; d.vy = -Math.abs(d.vy) * 0.7; d.bounces++; }

        // Die after many bounces or low velocity
        const speed = Math.sqrt(d.vx * d.vx + d.vy * d.vy);
        if (d.bounces > 8 || (speed < 0.3 && d.bounces > 2)) {
          d.alive = false;
          // Splatter
          for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 20;
            const sr = Math.random() * 3 + 1;
            paintCtx.beginPath();
            paintCtx.arc(d.x + Math.cos(angle) * dist, d.y + Math.sin(angle) * dist, sr, 0, Math.PI * 2);
            paintCtx.fillStyle = `hsla(${d.hue},85%,55%,0.4)`;
            paintCtx.fill();
          }
        }
      }

      // Remove dead drops
      drops = drops.filter(d => d.alive);

      // Update coverage
      if (time % 30 === 0) {
        const cov = getCoverage();
        coverageEl.textContent = cov + '%';
      }

      // End when all drops used and none alive
      if (dropsUsed >= MAX_DROPS && drops.length === 0) {
        running = false;
        const finalCov = getCoverage();
        coverageEl.textContent = finalCov + '%';
        if (finalCov > best) {
          best = finalCov;
          localStorage.setItem('grav-best', best);
          bestEl.textContent = best + '%';
        }
        overlay.querySelector('h3').textContent = 'CANVAS COMPLETE';
        overlay.querySelector('p').textContent = `You painted ${finalCov}% of the canvas. ${finalCov > 60 ? 'Beautiful chaos!' : 'Try shifting gravity more!'}`;
        startBtn.textContent = 'Paint Again';
        overlay.style.display = 'flex';
      }
    }

    function draw() {
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      const gridSize = 25;
      for (let x = 0; x <= W; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y <= H; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Paint layer
      ctx.drawImage(paintCanvas, 0, 0);

      // Live drops
      for (const d of drops) {
        if (!d.alive) continue;
        // Glow
        const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 3);
        glow.addColorStop(0, `hsla(${d.hue},90%,60%,0.4)`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${d.hue},85%,65%,0.9)`;
        ctx.fill();
      }

      // Gravity direction indicator
      const cx = W / 2, cy = H / 2;
      const arrowLen = 25;
      const ax = cx + gravity.x * arrowLen / 0.3;
      const ay = cy + gravity.y * arrowLen / 0.3;
      ctx.strokeStyle = 'rgba(57,255,20,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = 'rgba(57,255,20,0.5)';
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.fill();

      // Edge indicators
      ctx.font = '10px Inter, sans-serif';
      ctx.fillStyle = 'rgba(57,255,20,0.25)';
      ctx.textAlign = 'center';
      ctx.fillText('▲', W / 2, 15);
      ctx.fillText('▼', W / 2, H - 6);
      ctx.save();
      ctx.translate(10, H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('◀', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(W - 10, H / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('▶', 0, 0);
      ctx.restore();
    }

    function loop() {
      if (!running) return;
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      drops = [];
      dropsUsed = 0;
      spawnTimer = 0;
      time = 0;
      hueOffset = Math.random() * 360;
      gravity = { x: 0, y: 0.3 };
      dropsEl.textContent = MAX_DROPS;
      coverageEl.textContent = '0%';
      paintCtx.clearRect(0, 0, W, H);
      overlay.style.display = 'none';
      running = true;
      loop();
    }

    // Click/tap edges to change gravity
    canvas.addEventListener('click', e => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Determine which edge is closest
      const dTop = my, dBottom = H - my, dLeft = mx, dRight = W - mx;
      const min = Math.min(dTop, dBottom, dLeft, dRight);
      if (min === dTop) setGravity('up');
      else if (min === dBottom) setGravity('down');
      else if (min === dLeft) setGravity('left');
      else setGravity('right');
    });

    canvas.addEventListener('touchstart', e => {
      if (!running) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const touch = e.touches[0];
      const mx = touch.clientX - rect.left;
      const my = touch.clientY - rect.top;
      const dTop = my, dBottom = H - my, dLeft = mx, dRight = W - mx;
      const min = Math.min(dTop, dBottom, dLeft, dRight);
      if (min === dTop) setGravity('up');
      else if (min === dBottom) setGravity('down');
      else if (min === dLeft) setGravity('left');
      else setGravity('right');
    }, { passive: false });

    // Keyboard gravity control
    function onKey(e) {
      if (!running) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); setGravity('up'); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); setGravity('down'); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); setGravity('left'); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); setGravity('right'); }
    }
    document.addEventListener('keydown', onKey);

    startBtn.addEventListener('click', start);

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    return {
      destroy() {
        running = false;
        cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKey);
      }
    };
  }
};
