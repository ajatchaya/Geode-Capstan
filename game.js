(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const gameContainer = document.getElementById("gameContainer");
  const startOverlay = document.getElementById("startOverlay");
  const startButton = document.getElementById("startButton");

  const state = {
    isRunning: false,
    lastTime: 0,
    elapsed: 0,
    width: 0,
    height: 0,
    capstanAngle: 0,
  };

  function resizeCanvas() {
    const rect = gameContainer.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    state.width = rect.width;
    state.height = rect.height;

    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt) {
    state.elapsed += dt;
    if (state.isRunning) {
      state.capstanAngle += dt * 1.2;
    }
  }

  function drawBackground() {
    const { width, height } = state;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#101626");
    gradient.addColorStop(1, "#1b233a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawCapstan() {
    const { width, height, capstanAngle } = state;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.14;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(capstanAngle);

    // Outer ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#6c5ce7";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Capstan spokes
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * radius * 1.25, Math.sin(angle) * radius * 1.25);
      ctx.strokeStyle = "#a29bfe";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Center geode core
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = "#00cec9";
    ctx.fill();

    ctx.restore();
  }

  function render() {
    drawBackground();
    drawCapstan();

    if (state.isRunning) {
      ctx.fillStyle = "rgba(244, 246, 251, 0.85)";
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.fillText(`Running: ${state.elapsed.toFixed(1)}s`, 16, 28);
    }
  }

  function gameLoop(timestamp) {
    if (!state.lastTime) {
      state.lastTime = timestamp;
    }

    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
    state.lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function startGame() {
    state.isRunning = true;
    state.elapsed = 0;
    startOverlay.classList.add("hidden");
  }

  window.addEventListener("resize", resizeCanvas);
  startButton.addEventListener("click", startGame);

  resizeCanvas();
  requestAnimationFrame(gameLoop);
})();
