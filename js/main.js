/* ============================================
   STRANGE ARCADE — Main Controller
   ============================================ */

// ---- Star field particles ----
(function initStars() {
  const canvas = document.getElementById('stars');
  const ctx = canvas.getContext('2d');
  let stars = [];
  const COUNT = 120;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < COUNT; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.2 + 0.3,
      speed: Math.random() * 0.3 + 0.05,
      alpha: Math.random() * 0.6 + 0.2,
      pulse: Math.random() * Math.PI * 2,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      s.y -= s.speed;
      s.pulse += 0.02;
      if (s.y < -2) { s.y = canvas.height + 2; s.x = Math.random() * canvas.width; }
      const a = s.alpha * (0.6 + 0.4 * Math.sin(s.pulse));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,220,255,${a})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ---- Card preview animations ----
(function initPreviews() {
  document.querySelectorAll('.card-canvas').forEach(canvas => {
    const ctx = canvas.getContext('2d');
    const type = canvas.dataset.preview;
    let w, h, frame = 0;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * devicePixelRatio;
      canvas.height = rect.height * devicePixelRatio;
      w = canvas.width; h = canvas.height;
      ctx.scale(devicePixelRatio, devicePixelRatio);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);
    resize();

    const rw = () => w / devicePixelRatio;
    const rh = () => h / devicePixelRatio;

    function draw() {
      const W = rw(), H = rh();
      ctx.clearRect(0, 0, W, H);
      frame++;

      if (type === 'void') {
        // Swirling particles getting sucked into center
        const cx = W / 2, cy = H / 2;
        for (let i = 0; i < 40; i++) {
          const angle = (frame * 0.02) + (i / 40) * Math.PI * 2;
          const dist = 20 + (i * 2.5) + Math.sin(frame * 0.03 + i) * 15;
          const x = cx + Math.cos(angle) * dist;
          const y = cy + Math.sin(angle) * dist;
          const size = Math.max(1, 4 - i * 0.08);
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0,229,255,${0.8 - i * 0.015})`;
          ctx.fill();
        }
        // Center glow
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 25);
        grad.addColorStop(0, 'rgba(0,229,255,0.4)');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      else if (type === 'decay') {
        // Fading circles
        for (let i = 0; i < 12; i++) {
          const seed = i * 137.5;
          const x = (seed * 2.3) % W;
          const y = (seed * 1.7) % H;
          const life = (Math.sin(frame * 0.03 + i * 0.8) + 1) / 2;
          const r = 6 + life * 12;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,0,128,${life * 0.6})`;
          ctx.fill();
          // Death ring
          if (life < 0.3) {
            ctx.strokeStyle = `rgba(255,0,128,${(0.3 - life) * 2})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, r + 4 + (0.3 - life) * 30, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      else if (type === 'chromatic') {
        // Shifting color bands
        const hue = (frame * 2) % 360;
        for (let i = 0; i < 8; i++) {
          const x = (i / 8) * W;
          const bw = W / 8 + 2;
          const h2 = (hue + i * 45) % 360;
          const alpha = Math.abs(Math.sin(frame * 0.04 + i * 0.5)) * 0.5 + 0.1;
          ctx.fillStyle = `hsla(${h2},80%,60%,${alpha})`;
          ctx.fillRect(x, 0, bw, H);
        }
        // Floating orbs
        for (let i = 0; i < 6; i++) {
          const x = W / 2 + Math.cos(frame * 0.025 + i * 1.1) * (W * 0.3);
          const y = H / 2 + Math.sin(frame * 0.03 + i * 0.9) * (H * 0.3);
          const h2 = (hue + i * 60) % 360;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${h2},90%,65%,0.7)`;
          ctx.fill();
        }
      }

      else if (type === 'gravity') {
        // Paint trails with gravity
        const t = frame * 0.02;
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#050510';
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        for (let i = 0; i < 5; i++) {
          const trail = 30;
          for (let j = 0; j < trail; j++) {
            const tt = t - j * 0.03 + i * 1.2;
            const x = W / 2 + Math.sin(tt * 1.5) * (W * 0.35);
            const y = H / 2 + Math.cos(tt * 2.1) * (H * 0.3);
            const alpha = (1 - j / trail) * 0.7;
            const size = (1 - j / trail) * 4 + 1;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(57,255,20,${alpha})`;
            ctx.fill();
          }
        }
      }

      requestAnimationFrame(draw);
    }
    draw();
  });
})();

// ---- Scroll reveal ----
(function initReveal() {
  const cards = document.querySelectorAll('.card');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  cards.forEach(c => observer.observe(c));
})();

// ---- Modal system ----
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');

let activeGame = null;

function openGame(name) {
  const titles = { void: 'VOID', decay: 'DECAY', chromatic: 'CHROMATIC', gravity: 'GRAVITY PAINTER' };
  modalTitle.textContent = titles[name] || name.toUpperCase();
  modalBody.innerHTML = '';
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Each game module exposes a create function
  if (window.GameVoid && name === 'void') activeGame = window.GameVoid.create(modalBody);
  else if (window.GameDecay && name === 'decay') activeGame = window.GameDecay.create(modalBody);
  else if (window.GameChromatic && name === 'chromatic') activeGame = window.GameChromatic.create(modalBody);
  else if (window.GameGravity && name === 'gravity') activeGame = window.GameGravity.create(modalBody);
}

function closeGame() {
  if (activeGame && activeGame.destroy) activeGame.destroy();
  activeGame = null;
  modal.classList.remove('open');
  document.body.style.overflow = '';
  modalBody.innerHTML = '';
}

document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('click', () => openGame(card.dataset.game));
});
modalClose.addEventListener('click', closeGame);
modal.querySelector('.modal-backdrop').addEventListener('click', closeGame);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGame(); });
