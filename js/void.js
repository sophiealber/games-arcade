/* ============================================
   VOID — You are a black hole
   ============================================ */
window.GameVoid = {
  create(container) {
    const SIZE = Math.min(500, window.innerWidth - 60);
    const W = SIZE, H = SIZE;

    container.innerHTML = `
      <div class="game-hud" style="max-width:${W}px">
        <div><span class="label">Mass</span><br><span class="score" id="void-mass">0</span></div>
        <div style="text-align:right"><span class="label">Best</span><br><span class="best" id="void-best">0</span></div>
      </div>
      <div class="game-canvas-wrap" style="width:${W}px;height:${H}px">
        <canvas class="game-canvas" id="void-canvas" width="${W}" height="${H}"></canvas>
        <div class="game-overlay" id="void-overlay">
          <h3>VOID</h3>
          <p>You are a black hole. Move to consume particles. The bigger you get, the harder to control.</p>
          <button class="game-btn" id="void-start">Enter the Void</button>
        </div>
      </div>
      <p class="game-instructions">Mouse / touch to move. Consume everything. Don't let anything escape.</p>
    `;

    const canvas = document.getElementById('void-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('void-overlay');
    const massEl = document.getElementById('void-mass');
    const bestEl = document.getElementById('void-best');
    const startBtn = document.getElementById('void-start');

    let best = parseInt(localStorage.getItem('void-best') || '0');
    bestEl.textContent = best;

    let running = false, raf = 0;
    let hole = { x: W / 2, y: H / 2, r: 12, vx: 0, vy: 0, mass: 0 };
    let target = { x: W / 2, y: H / 2 };
    let particles = [];
    let escaped = 0;
    const MAX_ESCAPE = 10;
    let spawnTimer = 0;
    let difficulty = 1;

    function spawnParticle() {
      const side = Math.floor(Math.random() * 4);
      let x, y, vx, vy;
      const speed = 0.5 + Math.random() * 1.5 * difficulty;
      if (side === 0) { x = Math.random() * W; y = -10; vx = (Math.random() - 0.5) * speed; vy = speed; }
      else if (side === 1) { x = Math.random() * W; y = H + 10; vx = (Math.random() - 0.5) * speed; vy = -speed; }
      else if (side === 2) { x = -10; y = Math.random() * H; vx = speed; vy = (Math.random() - 0.5) * speed; }
      else { x = W + 10; y = Math.random() * H; vx = -speed; vy = (Math.random() - 0.5) * speed; }

      const types = ['normal', 'normal', 'normal', 'fast', 'heavy'];
      const type = types[Math.floor(Math.random() * types.length)];
      let r = 4 + Math.random() * 5;
      let color = `hsl(${180 + Math.random() * 40}, 90%, 65%)`;

      if (type === 'fast') { vx *= 2; vy *= 2; r = 3; color = `hsl(${40 + Math.random() * 20}, 100%, 65%)`; }
      if (type === 'heavy') { r = 8 + Math.random() * 4; vx *= 0.4; vy *= 0.4; color = `hsl(${280 + Math.random() * 30}, 80%, 55%)`; }

      particles.push({ x, y, vx, vy, r, color, type, alpha: 1 });
    }

    function update() {
      // Move hole toward target with inertia (more mass = more inertia)
      const inertia = 0.15 / (1 + hole.mass * 0.003);
      const friction = 0.92 - Math.min(hole.mass * 0.001, 0.15);
      hole.vx += (target.x - hole.x) * inertia;
      hole.vy += (target.y - hole.y) * inertia;
      hole.vx *= friction;
      hole.vy *= friction;
      hole.x += hole.vx;
      hole.y += hole.vy;
      hole.x = Math.max(hole.r, Math.min(W - hole.r, hole.x));
      hole.y = Math.max(hole.r, Math.min(H - hole.r, hole.y));

      // Spawn particles
      spawnTimer++;
      const spawnRate = Math.max(5, 25 - Math.floor(hole.mass / 5));
      if (spawnTimer >= spawnRate) { spawnParticle(); spawnTimer = 0; }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Gravitational pull toward hole
        const dx = hole.x - p.x, dy = hole.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pullRange = hole.r * 5;
        if (dist < pullRange) {
          const force = (1 - dist / pullRange) * 0.5 * (1 + hole.mass * 0.01);
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Check consumption
        if (dist < hole.r + p.r) {
          hole.mass += p.type === 'heavy' ? 3 : 1;
          hole.r = 12 + Math.sqrt(hole.mass) * 2;
          difficulty = 1 + hole.mass * 0.02;
          particles.splice(i, 1);
          massEl.textContent = hole.mass;
          continue;
        }

        // Check escape
        const margin = 50;
        if (p.x < -margin || p.x > W + margin || p.y < -margin || p.y > H + margin) {
          // Only count escape if particle was on screen before
          const wasOnScreen = p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10;
          if (!wasOnScreen) {
            // Still entering, let it through
          } else {
            escaped++;
            particles.splice(i, 1);
          }
        }
      }

      // Game over
      if (escaped >= MAX_ESCAPE) {
        running = false;
        if (hole.mass > best) {
          best = hole.mass;
          localStorage.setItem('void-best', best);
          bestEl.textContent = best;
        }
        overlay.querySelector('h3').textContent = 'COLLAPSED';
        overlay.querySelector('p').textContent = `${MAX_ESCAPE} particles escaped. Mass consumed: ${hole.mass}`;
        startBtn.textContent = 'Try Again';
        overlay.style.display = 'flex';
      }
    }

    function draw() {
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, W, H);

      // Particles
      for (const p of particles) {
        const dx = hole.x - p.x, dy = hole.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Stretch toward hole when close
        const stretch = dist < hole.r * 4 ? 1 + (1 - dist / (hole.r * 4)) * 0.5 : 1;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.scale(stretch, 1 / Math.sqrt(stretch));
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      // Black hole
      const grad = ctx.createRadialGradient(hole.x, hole.y, 0, hole.x, hole.y, hole.r * 3);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.3, 'rgba(0,0,0,0.9)');
      grad.addColorStop(0.5, 'rgba(0,229,255,0.15)');
      grad.addColorStop(0.7, 'rgba(0,229,255,0.05)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r * 3, 0, Math.PI * 2);
      ctx.fill();

      // Event horizon ring
      ctx.strokeStyle = `rgba(0,229,255,${0.3 + Math.sin(Date.now() * 0.005) * 0.15})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
      ctx.stroke();

      // Core
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r * 0.7, 0, Math.PI * 2);
      ctx.fill();

      // Escape counter
      ctx.fillStyle = 'rgba(255,0,128,0.7)';
      ctx.font = '12px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Escaped: ${escaped}/${MAX_ESCAPE}`, W - 12, 20);
    }

    function loop() {
      if (!running) return;
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      hole = { x: W / 2, y: H / 2, r: 12, vx: 0, vy: 0, mass: 0 };
      target = { x: W / 2, y: H / 2 };
      particles = [];
      escaped = 0;
      spawnTimer = 0;
      difficulty = 1;
      massEl.textContent = '0';
      overlay.style.display = 'none';
      running = true;
      loop();
    }

    // Input
    function setTarget(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      target.x = clientX - rect.left;
      target.y = clientY - rect.top;
    }
    canvas.addEventListener('mousemove', setTarget);
    canvas.addEventListener('touchmove', e => { e.preventDefault(); setTarget(e); }, { passive: false });
    canvas.addEventListener('touchstart', e => { e.preventDefault(); setTarget(e); }, { passive: false });

    startBtn.addEventListener('click', start);

    // Initial draw
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    return {
      destroy() {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
  }
};
