/* ============================================
   DECAY — Everything dies. Save what you can.
   ============================================ */
window.GameDecay = {
  create(container) {
    const SIZE = Math.min(500, window.innerWidth - 60);
    const W = SIZE, H = SIZE;

    container.innerHTML = `
      <div class="game-hud" style="max-width:${W}px">
        <div><span class="label">Saved</span><br><span class="score" id="decay-saved">0</span></div>
        <div style="text-align:center"><span class="label">Alive</span><br><span class="score" id="decay-alive" style="color:var(--pink)">0</span></div>
        <div style="text-align:right"><span class="label">Best</span><br><span class="best" id="decay-best">0</span></div>
      </div>
      <div class="game-canvas-wrap" style="width:${W}px;height:${H}px">
        <canvas class="game-canvas" id="decay-canvas" width="${W}" height="${H}"></canvas>
        <div class="game-overlay" id="decay-overlay">
          <h3>DECAY</h3>
          <p>Organisms are dying. Hover over them to restore life. If all die, it's over. How many can you save?</p>
          <button class="game-btn game-btn-pink" id="decay-start">Begin</button>
        </div>
      </div>
      <p class="game-instructions">Move cursor / finger over dying organisms to restore them. They slowly die again. Save 50 to win a round.</p>
    `;

    const canvas = document.getElementById('decay-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('decay-overlay');
    const savedEl = document.getElementById('decay-saved');
    const aliveEl = document.getElementById('decay-alive');
    const bestEl = document.getElementById('decay-best');
    const startBtn = document.getElementById('decay-start');

    let best = parseInt(localStorage.getItem('decay-best') || '0');
    bestEl.textContent = best;

    let running = false, raf = 0;
    let organisms = [];
    let cursor = { x: -100, y: -100 };
    let saved = 0;
    let spawnTimer = 0;
    let time = 0;
    let wave = 1;

    const TOUCH_RADIUS = 40;
    const MAX_ORGANISMS = 25;

    function makeOrganism() {
      const margin = 40;
      return {
        x: margin + Math.random() * (W - margin * 2),
        y: margin + Math.random() * (H - margin * 2),
        life: 1.0, // 1.0 = full, 0.0 = dead
        decayRate: 0.002 + Math.random() * 0.003 * wave,
        r: 10 + Math.random() * 8,
        pulse: Math.random() * Math.PI * 2,
        saved: false,
        hue: 320 + Math.random() * 40, // pink-ish
        segments: 5 + Math.floor(Math.random() * 4),
        rotSpeed: (Math.random() - 0.5) * 0.02,
        rot: Math.random() * Math.PI * 2,
      };
    }

    function update() {
      time++;
      spawnTimer++;

      // Spawn new organisms over time
      const spawnRate = Math.max(30, 120 - wave * 10);
      if (spawnTimer >= spawnRate && organisms.length < MAX_ORGANISMS) {
        organisms.push(makeOrganism());
        spawnTimer = 0;
      }

      let aliveCount = 0;

      for (const o of organisms) {
        if (o.life <= 0) continue;

        // Decay
        o.life -= o.decayRate;
        o.pulse += 0.05;
        o.rot += o.rotSpeed;

        // Check if cursor is touching
        const dx = cursor.x - o.x, dy = cursor.y - o.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < o.r + TOUCH_RADIUS) {
          o.life = Math.min(1.0, o.life + 0.04); // Heal
          // When fully healed, mark saved
          if (o.life > 0.95 && !o.saved) {
            o.saved = true;
            saved++;
            savedEl.textContent = saved;
          }
        }

        // Unsave if life drops below threshold
        if (o.life < 0.5 && o.saved) {
          o.saved = false;
        }

        if (o.life > 0) aliveCount++;
        else o.life = 0;
      }

      aliveEl.textContent = aliveCount;

      // Game over if all dead
      if (organisms.length >= 5 && aliveCount === 0) {
        running = false;
        if (saved > best) {
          best = saved;
          localStorage.setItem('decay-best', best);
          bestEl.textContent = best;
        }
        overlay.querySelector('h3').textContent = 'ALL LOST';
        overlay.querySelector('p').textContent = `Everything decayed. You saved ${saved} organisms.`;
        startBtn.textContent = 'Try Again';
        overlay.style.display = 'flex';
        return;
      }

      // Next wave every 50 saves
      if (saved >= wave * 50) {
        wave++;
        // Accelerate decay
        for (const o of organisms) {
          o.decayRate *= 1.2;
        }
      }
    }

    function draw() {
      // Fade background for trail effect
      ctx.fillStyle = 'rgba(5,5,16,0.3)';
      ctx.fillRect(0, 0, W, H);

      for (const o of organisms) {
        if (o.life <= 0) {
          // Dead: draw ghost
          ctx.globalAlpha = 0.1;
          ctx.strokeStyle = 'rgba(255,0,128,0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          continue;
        }

        const life = o.life;
        const r = o.r * (0.7 + life * 0.3);

        // Organic shape with segments
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);

        // Glow
        if (life > 0.5) {
          const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.5);
          glow.addColorStop(0, `hsla(${o.hue},90%,60%,${life * 0.15})`);
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.fillRect(-r * 3, -r * 3, r * 6, r * 6);
        }

        // Body
        ctx.beginPath();
        for (let i = 0; i <= o.segments; i++) {
          const angle = (i / o.segments) * Math.PI * 2;
          const wobble = 1 + Math.sin(o.pulse + i * 2) * 0.15 * life;
          const px = Math.cos(angle) * r * wobble;
          const py = Math.sin(angle) * r * wobble;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        const hue = o.hue - (1 - life) * 40; // Shift hue as dying
        const sat = 60 + life * 30;
        const lum = 20 + life * 40;
        ctx.fillStyle = `hsla(${hue},${sat}%,${lum}%,${0.3 + life * 0.7})`;
        ctx.fill();

        // Life ring
        ctx.strokeStyle = `hsla(${o.hue},90%,60%,${life * 0.8})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2 * life);
        ctx.stroke();

        // Death particles when low
        if (life < 0.4) {
          for (let i = 0; i < 3; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = r + Math.random() * 15;
            const size = Math.random() * 2;
            ctx.fillStyle = `rgba(255,0,128,${(0.4 - life) * Math.random()})`;
            ctx.beginPath();
            ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, size, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      // Cursor aura
      if (running) {
        const cursorGrad = ctx.createRadialGradient(cursor.x, cursor.y, 0, cursor.x, cursor.y, TOUCH_RADIUS);
        cursorGrad.addColorStop(0, 'rgba(255,0,128,0.15)');
        cursorGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = cursorGrad;
        ctx.beginPath();
        ctx.arc(cursor.x, cursor.y, TOUCH_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wave indicator
      if (running) {
        ctx.fillStyle = 'rgba(255,0,128,0.4)';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`Wave ${wave}`, W - 12, 20);
      }
    }

    function loop() {
      if (!running) return;
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      organisms = [];
      for (let i = 0; i < 8; i++) organisms.push(makeOrganism());
      saved = 0;
      wave = 1;
      spawnTimer = 0;
      time = 0;
      savedEl.textContent = '0';
      aliveEl.textContent = organisms.length;
      overlay.style.display = 'none';
      running = true;
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, W, H);
      loop();
    }

    function setCursor(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      cursor.x = clientX - rect.left;
      cursor.y = clientY - rect.top;
    }
    canvas.addEventListener('mousemove', setCursor);
    canvas.addEventListener('touchmove', e => { e.preventDefault(); setCursor(e); }, { passive: false });
    canvas.addEventListener('touchstart', e => { e.preventDefault(); setCursor(e); }, { passive: false });

    startBtn.addEventListener('click', start);

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    return { destroy() { running = false; cancelAnimationFrame(raf); } };
  }
};
