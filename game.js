(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const gameContainer = document.getElementById("gameContainer");
  const startOverlay = document.getElementById("startOverlay");
  const startButton = document.getElementById("startButton");
  const victoryOverlay = document.getElementById("victoryOverlay");
  const victoryTitle = document.getElementById("victoryTitle");
  const victoryStats = document.getElementById("victoryStats");
  const continueButton = document.getElementById("continueButton");
  const victoryRestartButton = document.getElementById("victoryRestartButton");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const gameOverStats = document.getElementById("gameOverStats");
  const retryButton = document.getElementById("retryButton");
  const menuRestartButton = document.getElementById("menuRestartButton");
  const hudControls = document.getElementById("hudControls");
  const pauseButton = document.getElementById("pauseButton");
  const hudRestartButton = document.getElementById("hudRestartButton");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeButton = document.getElementById("resumeButton");
  const pauseRestartButton = document.getElementById("pauseRestartButton");

  const keys = {
    left: false,
    right: false,
    jump: false,
    haulLeft: false,
    haulRight: false,
  };

  const state = {
    isRunning: false,
    isPaused: false,
    level: 1,
    gameOver: false,
    lastTime: 0,
    elapsed: 0,
    width: 0,
    height: 0,
    capstanAngle: 0,
    capstanNodes: [],
    ratchet: {
      locked: false,
      hoveredNode: -1,
      tutorialDone: false,
    },
    chains: {
      leftTension: 0.25,
      rightTension: 0.25,
      haulDir: 0, // -1 = hauling left, 1 = hauling right, 0 = idle
      mouseHaulDir: 0,
    },
    current: {
      strength: 45,
      dir: 1,
      phase: 0,
      particles: [],
    },
    chutes: {
      left: { x: 0, y: 0, w: 38, h: 64, count: 0, flash: 0 },
      right: { x: 0, y: 0, w: 38, h: 64, count: 0, flash: 0 },
      target: 5,
      maxImbalance: 2,
      cooldown: 0,
      objectiveComplete: false,
    },
    shards: [],
    platforms: [],
    barge: {
      x: 0,
      y: 0,
      w: 150,
      h: 28,
      vx: 85,
      baseSpeed: 85,
      dir: 1,
      minX: 0,
      maxX: 0,
      isLoaded: false,
      weightResistance: 0.5,
    },
    player: {
      x: 0,
      y: 0,
      w: 28,
      h: 40,
      vx: 0,
      vy: 0,
      speed: 280,
      jumpForce: 560,
      gravity: 1400,
      onGround: false,
      facing: 1,
      hp: 3,
      maxHp: 3,
      invulnTimer: 0,
    },
  };

  function resetPlayer() {
    const { width, height, player } = state;
    const groundHeight = Math.max(48, height * 0.11);
    player.x = width * 0.15;
    player.y = height - groundHeight - player.h;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    player.facing = 1;
    player.hp = player.maxHp;
    player.invulnTimer = 0;
  }

  function buildShards() {
    const { width, height, level } = state;
    if (level >= 2) {
      state.shards = [
        { x: width * 0.22, baseY: height * 0.22, y: height * 0.22, w: 18, h: 34, amp: height * 0.24, speed: 2.0, phase: 0 },
        { x: width * 0.4, baseY: height * 0.18, y: height * 0.18, w: 18, h: 36, amp: height * 0.28, speed: 2.4, phase: 1.3 },
        { x: width * 0.58, baseY: height * 0.2, y: height * 0.2, w: 18, h: 36, amp: height * 0.26, speed: 2.2, phase: 2.7 },
        { x: width * 0.76, baseY: height * 0.24, y: height * 0.24, w: 18, h: 34, amp: height * 0.24, speed: 2.1, phase: 4.1 },
      ];
    } else {
      // Prepared for Level 2 (inactive in Level 1)
      state.shards = [
        { x: width * 0.3, baseY: height * 0.24, y: height * 0.24, w: 18, h: 34, amp: height * 0.18, speed: 1.8, phase: 0 },
        { x: width * 0.5, baseY: height * 0.2, y: height * 0.2, w: 18, h: 36, amp: height * 0.22, speed: 2.2, phase: 1.6 },
        { x: width * 0.7, baseY: height * 0.26, y: height * 0.26, w: 18, h: 34, amp: height * 0.18, speed: 1.9, phase: 3.1 },
      ];
    }
  }

  function buildLevel() {
    const { width, height } = state;
    const groundHeight = Math.max(48, height * 0.11);

    state.platforms = [
      // Ground
      { x: 0, y: height - groundHeight, w: width, h: groundHeight, isGround: true },
      // Elevated platforms
      { x: width * 0.12, y: height * 0.68, w: width * 0.2, h: 18, isGround: false },
      { x: width * 0.4, y: height * 0.54, w: width * 0.2, h: 18, isGround: false },
      { x: width * 0.68, y: height * 0.66, w: width * 0.2, h: 18, isGround: false },
      { x: width * 0.24, y: height * 0.36, w: width * 0.16, h: 16, isGround: false },
      { x: width * 0.6, y: height * 0.34, w: width * 0.16, h: 16, isGround: false },
    ];

    const barge = state.barge;
    barge.w = Math.max(120, Math.min(180, width * 0.16));
    barge.h = 26;
    barge.minX = width * 0.08;
    barge.maxX = width * 0.92 - barge.w;
    barge.y = height - groundHeight - barge.h - 14;
    if (barge.x === 0) {
      barge.x = width * 0.42;
    } else {
      barge.x = Math.max(barge.minX, Math.min(barge.maxX, barge.x));
    }

    const nodeY = barge.y + barge.h * 0.5;
    const nodeRadius = Math.max(20, Math.min(30, width * 0.026));
    state.capstanNodes = [
      { x: width * 0.06, y: nodeY, r: nodeRadius },
      { x: width * 0.94, y: nodeY, r: nodeRadius },
    ];

    // Initialize moving current particles in the lower channel
    const channelTop = height - groundHeight - 28;
    state.current.particles = Array.from({ length: 18 }, (_, i) => ({
      x: (width / 18) * i,
      y: channelTop + (i % 3) * 9,
      len: 18 + (i % 4) * 8,
    }));

    // Position left and right output chutes above each capstan dock
    const chuteY = barge.y - 78;
    state.chutes.left.x = width * 0.05;
    state.chutes.left.y = chuteY;
    state.chutes.right.x = width * 0.95 - state.chutes.right.w;
    state.chutes.right.y = chuteY;

    buildShards();
  }

  function resizeCanvas() {
    const rect = gameContainer.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    state.width = rect.width;
    state.height = rect.height;

    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildLevel();
    if (!state.isRunning) {
      resetPlayer();
    }
  }

  function updatePlayer(dt) {
    const { player, platforms, width } = state;

    // Horizontal movement
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    player.vx = moveDir * player.speed;
    if (moveDir !== 0) {
      player.facing = moveDir;
    }

    player.x += player.vx * dt;
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > width) player.x = width - player.w;

    // Jumping
    if (keys.jump && player.onGround) {
      player.vy = -player.jumpForce;
      player.onGround = false;
    }

    // Gravity & vertical movement
    const prevBottom = player.y + player.h;
    player.vy += player.gravity * dt;
    player.y += player.vy * dt;
    player.onGround = false;

    // Platform & ground collision (landing from above)
    state.barge.isLoaded = false;
    const surfaces = [...platforms, state.barge];
    for (const p of surfaces) {
      const withinX = player.x + player.w > p.x && player.x < p.x + p.w;
      const crossedTop = prevBottom <= p.y + 4 && player.y + player.h >= p.y;

      if (withinX && player.vy >= 0 && crossedTop) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        if (p === state.barge) {
          state.barge.isLoaded = true;
          player.x += state.barge.vx * dt;
        }
        break;
      }
    }
  }

  function updateCurrent(dt) {
    const { current, width } = state;
    current.phase += dt * 0.35;
    // Gently alternate current direction over time
    current.dir = Math.sin(current.phase) >= 0 ? 1 : -1;

    const flowSpeed = current.strength * 2.2 * current.dir;
    for (const p of current.particles) {
      p.x += flowSpeed * dt;
      if (p.x > width + p.len) p.x = -p.len;
      if (p.x < -p.len) p.x = width + p.len;
    }
  }

  function updateBarge(dt) {
    const { barge, ratchet, chains, current } = state;

    // Determine hauling direction from keyboard or mouse hold
    let haulDir = chains.mouseHaulDir;
    if (keys.haulLeft) haulDir = -1;
    if (keys.haulRight) haulDir = 1;
    chains.haulDir = haulDir;

    if (ratchet.locked) {
      barge.vx = 0;
      chains.leftTension += (0.6 - chains.leftTension) * Math.min(1, dt * 6);
      chains.rightTension += (0.6 - chains.rightTension) * Math.min(1, dt * 6);
      return;
    }

    const loadFactor = barge.isLoaded ? barge.weightResistance : 1.0;
    const haulForce = haulDir * barge.baseSpeed * loadFactor;
    // Current pushes the barge; heavier loaded barge resists current more
    const currentResistance = barge.isLoaded ? 0.55 : 0.85;
    const currentForce = current.dir * current.strength * currentResistance;
    const targetVx = haulForce + currentForce;

    // Smoothly damp toward target velocity to simulate heavy mass & weight resistance
    const damping = Math.min(1, dt * 4.5);
    barge.vx += (targetVx - barge.vx) * damping;

    barge.x += barge.vx * dt;
    if (barge.x <= barge.minX) {
      barge.x = barge.minX;
      barge.vx = 0;
    } else if (barge.x >= barge.maxX) {
      barge.x = barge.maxX;
      barge.vx = 0;
    }

    // Update chain tension based on hauling direction and load
    const extraLoad = barge.isLoaded ? 0.25 : 0;
    const targetLeft = haulDir === -1 ? Math.min(1, 0.75 + extraLoad) : haulDir === 1 ? 0.15 : 0.3;
    const targetRight = haulDir === 1 ? Math.min(1, 0.75 + extraLoad) : haulDir === -1 ? 0.15 : 0.3;
    chains.leftTension += (targetLeft - chains.leftTension) * Math.min(1, dt * 6);
    chains.rightTension += (targetRight - chains.rightTension) * Math.min(1, dt * 6);
  }

  function updateChutes(dt) {
    const { chutes, barge } = state;
    if (chutes.left.flash > 0) chutes.left.flash = Math.max(0, chutes.left.flash - dt * 2.5);
    if (chutes.right.flash > 0) chutes.right.flash = Math.max(0, chutes.right.flash - dt * 2.5);
    if (chutes.cooldown > 0) chutes.cooldown = Math.max(0, chutes.cooldown - dt);

    if (chutes.objectiveComplete) return;

    // Distribute supply when barge reaches left or right output chute
    if (chutes.cooldown <= 0) {
      if (barge.x <= barge.minX + 6) {
        chutes.left.count += 1;
        chutes.left.flash = 1;
        chutes.cooldown = 1.1;
      } else if (barge.x >= barge.maxX - 6) {
        chutes.right.count += 1;
        chutes.right.flash = 1;
        chutes.cooldown = 1.1;
      }
    }

    const imbalance = Math.abs(chutes.left.count - chutes.right.count);
    if (
      chutes.left.count >= chutes.target &&
      chutes.right.count >= chutes.target &&
      imbalance <= chutes.maxImbalance
    ) {
      chutes.objectiveComplete = true;
      state.ratchet.locked = true;
      showVictoryScreen();
    }
  }

  function updateShards(dt) {
    // Hazards are prepared for Level 2 and remain inactive in Level 1
    if (state.level < 2 || state.gameOver || state.chutes.objectiveComplete) return;

    const { player, shards } = state;
    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }

    for (const s of shards) {
      s.phase += s.speed * dt;
      const wave = Math.sin(s.phase);
      s.y = s.baseY + (wave * 0.5 + 0.5) * s.amp;
      s.warning = wave < -0.55; // Telegraph before downward plunge

      // AABB collision detection with player
      if (player.invulnTimer <= 0) {
        const hit =
          player.x < s.x + s.w &&
          player.x + player.w > s.x &&
          player.y < s.y + s.h &&
          player.y + player.h > s.y;

        if (hit) {
          player.hp = Math.max(0, player.hp - 1);
          player.invulnTimer = 1.2;
          player.vy = -260;
          if (player.hp <= 0) {
            state.gameOver = true;
            state.ratchet.locked = true;
            showGameOverScreen();
          }
        }
      }
    }
  }

  function update(dt) {
    state.elapsed += state.isRunning && !state.isPaused && !state.gameOver && !state.chutes.objectiveComplete ? dt : 0;
    if (state.isRunning && !state.isPaused && !state.gameOver) {
      updateCurrent(dt);
      updateBarge(dt);
      updateChutes(dt);
      updateShards(dt);
      state.capstanAngle += (state.barge.vx / 45) * dt;
      updatePlayer(dt);
    }
  }

  function drawBackground() {
    const { width, height, elapsed } = state;

    // Deep geode cavern gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#0b0d1a");
    gradient.addColorStop(0.55, "#151a30");
    gradient.addColorStop(1, "#1e2240");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Subtle ambient crystal glow
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      20,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.55
    );
    glow.addColorStop(0, "rgba(108, 92, 231, 0.18)");
    glow.addColorStop(0.6, "rgba(0, 206, 201, 0.06)");
    glow.addColorStop(1, "rgba(11, 13, 26, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Crystalline geode clusters in background
    const clusters = [
      { x: 0.14, y: 0.82, scale: 1.0, hue: "#7c5cff" },
      { x: 0.34, y: 0.86, scale: 0.8, hue: "#00cec9" },
      { x: 0.55, y: 0.84, scale: 1.1, hue: "#a29bfe" },
      { x: 0.82, y: 0.83, scale: 0.95, hue: "#00b894" },
    ];

    clusters.forEach((c, idx) => {
      const cx = width * c.x;
      const cy = height * c.y;
      const shimmer = 0.65 + 0.25 * Math.sin(elapsed * 1.5 + idx * 1.7);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(c.scale, c.scale);
      ctx.globalAlpha = shimmer * 0.45;

      const shards = [
        { dx: -24, w: 18, h: 68, tilt: -0.22 },
        { dx: 0, w: 22, h: 92, tilt: 0.04 },
        { dx: 24, w: 16, h: 60, tilt: 0.26 },
      ];

      shards.forEach((s) => {
        ctx.save();
        ctx.translate(s.dx, 0);
        ctx.rotate(s.tilt);
        ctx.beginPath();
        ctx.moveTo(-s.w / 2, 0);
        ctx.lineTo(0, -s.h);
        ctx.lineTo(s.w / 2, 0);
        ctx.closePath();
        ctx.fillStyle = c.hue;
        ctx.fill();

        // Crystal facet highlight
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s.h);
        ctx.lineTo(s.w / 2, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    });
  }

  function drawCaveEnvironment() {
    const { width, height } = state;

    // Cave ceiling with stalactites
    ctx.fillStyle = "#090b14";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    const spikes = 12;
    for (let i = spikes; i >= 0; i--) {
      const x = (width / spikes) * i;
      const drop = i % 2 === 0 ? height * 0.08 : height * 0.035;
      ctx.lineTo(x, drop);
    }
    ctx.closePath();
    ctx.fill();

    // Left and right rocky cavern walls
    ctx.fillStyle = "#0c0f1c";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.05, height * 0.25);
    ctx.lineTo(width * 0.03, height * 0.6);
    ctx.lineTo(width * 0.06, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width, 0);
    ctx.lineTo(width * 0.95, height * 0.28);
    ctx.lineTo(width * 0.97, height * 0.62);
    ctx.lineTo(width * 0.94, height);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  function drawCurrents() {
    const { current } = state;
    ctx.save();
    ctx.strokeStyle = "rgba(0, 206, 201, 0.32)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    for (const p of current.particles) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.len * current.dir, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlatforms() {
    state.platforms.forEach((p) => {
      if (p.isGround) {
        ctx.fillStyle = "#1a2033";
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Top rocky crust
        ctx.fillStyle = "#2b3554";
        ctx.fillRect(p.x, p.y, p.w, 6);
      } else {
        // Platform body
        ctx.fillStyle = "#232c47";
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Top highlight ledge
        ctx.fillStyle = "#48598a";
        ctx.fillRect(p.x, p.y, p.w, 4);

        // Subtle crystal trim
        ctx.fillStyle = "rgba(0, 206, 201, 0.35)";
        ctx.fillRect(p.x + 8, p.y + p.h - 3, p.w - 16, 2);
      }
    });
  }

  function drawAnchorChains() {
    const { capstanNodes, barge, chains } = state;
    if (capstanNodes.length < 2) return;

    const leftNode = capstanNodes[0];
    const rightNode = capstanNodes[1];
    const bargeMidY = barge.y + barge.h * 0.5;

    const segments = [
      {
        x1: leftNode.x,
        y1: leftNode.y,
        x2: barge.x + 6,
        y2: bargeMidY,
        tension: chains.leftTension,
      },
      {
        x1: barge.x + barge.w - 6,
        y1: bargeMidY,
        x2: rightNode.x,
        y2: rightNode.y,
        tension: chains.rightTension,
      },
    ];

    segments.forEach(({ x1, y1, x2, y2, tension }) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const linkSpacing = 12;
      const count = Math.max(1, Math.floor(dist / linkSpacing));
      const sag = (1 - tension) * 18;

      ctx.save();
      ctx.strokeStyle = tension > 0.65 ? "#00cec9" : "#636e72";
      ctx.lineWidth = tension > 0.65 ? 2.5 : 2;

      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const lx = x1 + dx * t;
        const ly = y1 + dy * t + Math.sin(t * Math.PI) * sag;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 4.5, 2.5, Math.atan2(dy, dx), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawCapstanNodes() {
    const { capstanNodes, capstanAngle, ratchet } = state;

    capstanNodes.forEach((node, idx) => {
      const { x, y, r } = node;
      const isHovered = ratchet.hoveredNode === idx;

      ctx.save();
      ctx.translate(x, y);

      if (isHovered) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(0, 206, 201, 0.5)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(capstanAngle);

      // Outer quartz wheel rim
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = ratchet.locked ? "#ff7675" : "#a29bfe";
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Rotating quartz crystal spokes
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(r * 0.92, 0);
        ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fillStyle = ratchet.locked
          ? "rgba(255, 118, 117, 0.65)"
          : "rgba(162, 155, 254, 0.75)";
        ctx.fill();
        ctx.restore();
      }

      // Glowing quartz hub
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = ratchet.locked ? "#ff7675" : "#00cec9";
      ctx.fill();

      ctx.restore();

      // Ratchet pawl indicator at top of wheel
      ctx.beginPath();
      ctx.moveTo(-6, -r - 8);
      ctx.lineTo(6, -r - 8);
      ctx.lineTo(0, ratchet.locked ? -r + 2 : -r - 2);
      ctx.closePath();
      ctx.fillStyle = ratchet.locked ? "#ff7675" : "#dfe6e9";
      ctx.fill();

      ctx.restore();
    });
  }

  function drawBarge() {
    const { x, y, w, h } = state.barge;

    ctx.save();

    // Heavy armored hull
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 14, y + h);
    ctx.lineTo(x + 14, y + h);
    ctx.closePath();
    ctx.fillStyle = "#3d352e";
    ctx.fill();

    // Top deck plate
    ctx.fillStyle = "#63574b";
    ctx.fillRect(x, y, w, 6);

    // Iron reinforcement band
    ctx.fillStyle = "#2b2f3a";
    ctx.fillRect(x + 8, y + 10, w - 16, 5);

    // Glowing crystal lantern on bow/stern
    ctx.fillStyle = "#00cec9";
    ctx.fillRect(x + 14, y - 6, 8, 6);
    ctx.fillRect(x + w - 22, y - 6, 8, 6);

    ctx.restore();
  }

  function drawShards() {
    if (state.level < 2) return;

    state.shards.forEach((s) => {
      const cx = s.x + s.w / 2;
      ctx.save();

      // Warning pulse ring before plunging
      if (s.warning) {
        ctx.beginPath();
        ctx.arc(cx, s.y + s.h / 2, 24, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 118, 117, 0.75)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 118, 117, 0.35)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, s.y + s.h);
        ctx.lineTo(cx, s.baseY + s.amp + s.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Glowing crystal shard body
      ctx.shadowColor = s.warning ? "#ff7675" : "#e84393";
      ctx.shadowBlur = s.warning ? 18 : 12;
      ctx.fillStyle = s.warning ? "#ff7675" : "#fd79a8";
      ctx.beginPath();
      ctx.moveTo(cx, s.y);
      ctx.lineTo(s.x + s.w, s.y + s.h * 0.45);
      ctx.lineTo(cx, s.y + s.h);
      ctx.lineTo(s.x, s.y + s.h * 0.45);
      ctx.closePath();
      ctx.fill();

      // Inner bright facet
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.beginPath();
      ctx.moveTo(cx, s.y + 4);
      ctx.lineTo(s.x + s.w - 4, s.y + s.h * 0.45);
      ctx.lineTo(cx, s.y + s.h * 0.55);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    });
  }

  function drawPlayer() {
    const { x, y, w, h, facing, invulnTimer } = state.player;
    if (invulnTimer > 0 && Math.floor(invulnTimer * 12) % 2 === 0) return;

    ctx.save();

    // Body
    ctx.fillStyle = "#e17055";
    ctx.fillRect(x, y + 10, w, h - 10);

    // Helmet / head
    ctx.fillStyle = "#fdcb6e";
    ctx.fillRect(x + 2, y, w - 4, 14);

    // Headlamp / visor facing direction
    const visorX = facing === 1 ? x + w - 10 : x + 2;
    ctx.fillStyle = "#00cec9";
    ctx.fillRect(visorX, y + 4, 8, 5);

    ctx.restore();
  }

  function drawChutes() {
    const { left, right } = state.chutes;

    [
      { chute: left, isLeft: true },
      { chute: right, isLeft: false },
    ].forEach(({ chute, isLeft }) => {
      const { x, y, w, h, flash, count } = chute;
      ctx.save();

      // Chute funnel body
      ctx.fillStyle = flash > 0 ? "#00cec9" : "#2d3436";
      ctx.strokeStyle = flash > 0 ? "#ffffff" : "#6c5ce7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w - 6, y + h);
        ctx.lineTo(x + 6, y + h);
      } else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w - 6, y + h);
        ctx.lineTo(x + 6, y + h);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Supply counter label above chute
      ctx.fillStyle = "#f4f6fb";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${count}/${state.chutes.target}`, x + w / 2, y - 8);

      ctx.restore();
    });
  }

  function drawSupplyHUD() {
    if (!state.isRunning) return;
    const { width, height, chutes } = state;
    const { left, right, target, maxImbalance, objectiveComplete } = chutes;
    const imbalance = Math.abs(left.count - right.count);
    const balanced = imbalance <= maxImbalance;

    const panelW = Math.min(380, width - 32);
    const panelH = 54;
    const panelX = (width - panelW) / 2;
    const panelY = 12;

    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 35, 0.82)";
    ctx.strokeStyle = objectiveComplete
      ? "#00b894"
      : balanced
      ? "rgba(108, 92, 231, 0.65)"
      : "#ff7675";
    ctx.lineWidth = 1.5;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // Left progress bar
    const barW = panelW * 0.34;
    const barH = 10;
    const leftRatio = Math.min(1, left.count / target);
    const rightRatio = Math.min(1, right.count / target);

    ctx.fillStyle = "#dfe6e9";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`LEFT ${left.count}/${target}`, panelX + 12, panelY + 18);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(panelX + 12, panelY + 25, barW, barH);
    ctx.fillStyle = "#00cec9";
    ctx.fillRect(panelX + 12, panelY + 25, barW * leftRatio, barH);

    // Right progress bar
    const rightBarX = panelX + panelW - 12 - barW;
    ctx.fillStyle = "#dfe6e9";
    ctx.textAlign = "right";
    ctx.fillText(`RIGHT ${right.count}/${target}`, panelX + panelW - 12, panelY + 18);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(rightBarX, panelY + 25, barW, barH);
    ctx.fillStyle = "#a29bfe";
    ctx.fillRect(rightBarX, panelY + 25, barW * rightRatio, barH);

    // Center balance status & Level 1 objective
    ctx.textAlign = "center";
    ctx.font = "700 11px system-ui, sans-serif";
    if (objectiveComplete) {
      ctx.fillStyle = "#00b894";
      ctx.fillText("LEVEL 1 COMPLETE!", width / 2, panelY + 46);
    } else if (balanced) {
      ctx.fillStyle = "#81ecec";
      ctx.fillText(`LVL 1 • BALANCED (diff: ${imbalance})`, width / 2, panelY + 46);
    } else {
      ctx.fillStyle = "#ff7675";
      ctx.fillText(`LVL 1 • IMBALANCED (diff: ${imbalance})`, width / 2, panelY + 46);
    }

    // Barge hauling progress bar inside bottom of panel
    const { barge, ratchet, chains } = state;
    const bargeSpan = Math.max(1, barge.maxX - barge.minX);
    const bargeProgress = Math.max(0, Math.min(1, (barge.x - barge.minX) / bargeSpan));
    const trackX = panelX + 12;
    const trackW = panelW - 24;
    const trackY = panelY + panelH + 4;
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(trackX, trackY, trackW, 6);
    ctx.fillStyle = ratchet.locked ? "#ff7675" : "#fdcb6e";
    ctx.fillRect(trackX + bargeProgress * (trackW - 18), trackY - 1, 18, 8);

    // Subtle objective subtitle below progress track
    ctx.fillStyle = "rgba(244, 246, 251, 0.78)";
    ctx.font = "500 11px system-ui, sans-serif";
    ctx.fillText(
      `Level ${state.level} Objective: Deliver ${target} to each chute (max diff ${maxImbalance})  •  Q/C: Haul  •  E/R: Lock`,
      width / 2,
      panelY + panelH + 24
    );

    // One-time ratchet tutorial callout
    if (!state.ratchet.tutorialDone && !objectiveComplete) {
      ctx.fillStyle = "rgba(253, 203, 110, 0.92)";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(
        "Tip: Press E / R or click a quartz wheel to lock the ratchet against the current!",
        width / 2,
        panelY + panelH + 44
      );
    }

    // Victory banner overlay
    if (objectiveComplete) {
      const bannerW = Math.min(340, width - 40);
      const bannerH = 68;
      const bx = (width - bannerW) / 2;
      const by = height * 0.28;
      ctx.fillStyle = "rgba(11, 14, 23, 0.9)";
      ctx.strokeStyle = "#00b894";
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bannerW, bannerH);
      ctx.strokeRect(bx, by, bannerW, bannerH);

      ctx.fillStyle = "#00b894";
      ctx.font = "700 18px system-ui, sans-serif";
      const isFinal = state.level >= 2;
      ctx.fillText(
        isFinal ? "All Levels Complete!" : "Level 1 Complete!",
        width / 2,
        by + 28
      );
      ctx.fillStyle = "#f4f6fb";
      ctx.font = "500 12px system-ui, sans-serif";
      ctx.fillText(
        isFinal
          ? `Time: ${state.elapsed.toFixed(1)}s  •  Press Enter to play again`
          : `Time: ${state.elapsed.toFixed(1)}s  •  Press Enter for Level 2`,
        width / 2,
        by + 50
      );
    }

    ctx.restore();
  }

  function render() {
    drawBackground();
    drawCaveEnvironment();
    drawCurrents();
    drawPlatforms();
    drawChutes();
    drawAnchorChains();
    drawCapstanNodes();
    drawBarge();
    drawShards();
    drawPlayer();
    drawSupplyHUD();

    if (state.isRunning && state.gameOver) {
      const { width, height } = state;
      const bw = Math.min(340, width - 40);
      const bh = 74;
      const bx = (width - bw) / 2;
      const by = height * 0.28;
      ctx.save();
      ctx.fillStyle = "rgba(11, 14, 23, 0.92)";
      ctx.strokeStyle = "#ff7675";
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff7675";
      ctx.font = "700 18px system-ui, sans-serif";
      ctx.fillText("Sharded! Level Failed", width / 2, by + 30);
      ctx.fillStyle = "#f4f6fb";
      ctx.font = "500 12px system-ui, sans-serif";
      ctx.fillText("Press Enter to retry level", width / 2, by + 54);
      ctx.restore();
    }

    if (state.isRunning) {
      ctx.fillStyle = "rgba(244, 246, 251, 0.9)";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "left";
      const capstanStatus = state.ratchet.locked
        ? "LOCKED"
        : state.chains.haulDir === -1
        ? "HAULING LEFT"
        : state.chains.haulDir === 1
        ? "HAULING RIGHT"
        : "IDLE";
      const playerState = state.barge.isLoaded ? "On Barge (Loaded)" : "On Foot";
      ctx.fillText(
        `LEVEL ${state.level}  •  HP: ${state.player.hp}/${state.player.maxHp} (${playerState})`,
        16,
        24
      );
      ctx.fillStyle = "rgba(162, 155, 254, 0.92)";
      ctx.fillText(`Capstan: ${capstanStatus}  •  Time: ${state.elapsed.toFixed(1)}s`, 16, 42);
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

  function showVictoryScreen() {
    const isFinal = state.level >= 2;
    victoryTitle.textContent = isFinal ? "All Levels Complete!" : "Level 1 Complete!";
    victoryStats.textContent = `Time: ${state.elapsed.toFixed(1)}s  •  Left: ${state.chutes.left.count}/${state.chutes.target}  •  Right: ${state.chutes.right.count}/${state.chutes.target}`;
    continueButton.textContent = isFinal ? "Play Again" : "Continue to Level 2";
    victoryOverlay.classList.remove("hidden");
  }

  function showGameOverScreen() {
    gameOverStats.textContent = `Failed on Level ${state.level} at ${state.elapsed.toFixed(1)}s  •  Left: ${state.chutes.left.count}/${state.chutes.target}  •  Right: ${state.chutes.right.count}/${state.chutes.target}`;
    gameOverOverlay.classList.remove("hidden");
  }

  function togglePause() {
    if (!state.isRunning || state.gameOver || state.chutes.objectiveComplete) return;
    state.isPaused = !state.isPaused;
    pauseOverlay.classList.toggle("hidden", !state.isPaused);
    pauseButton.textContent = state.isPaused ? "Resume" : "Pause";
  }

  function startGame(levelNum = 1) {
    state.isRunning = true;
    state.isPaused = false;
    state.level = levelNum;
    state.gameOver = false;
    state.elapsed = 0;
    state.capstanAngle = 0;
    state.ratchet.locked = false;
    state.ratchet.hoveredNode = -1;

    // Reset input state
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys.haulLeft = false;
    keys.haulRight = false;
    state.chains.leftTension = 0.25;
    state.chains.rightTension = 0.25;
    state.chains.haulDir = 0;
    state.chains.mouseHaulDir = 0;

    // Reset current state & scale challenge for Level 2
    state.current.phase = 0;
    state.current.dir = 1;
    if (levelNum >= 2) {
      state.current.strength = 68;
      state.barge.weightResistance = 0.42;
      state.chutes.target = 7;
      state.chutes.maxImbalance = 1;
    } else {
      state.current.strength = 45;
      state.barge.weightResistance = 0.5;
      state.chutes.target = 5;
      state.chutes.maxImbalance = 2;
    }

    // Reset barge position & load
    state.barge.x = state.width * 0.42;
    state.barge.vx = 0;
    state.barge.isLoaded = false;

    state.chutes.left.count = 0;
    state.chutes.left.flash = 0;
    state.chutes.right.count = 0;
    state.chutes.right.flash = 0;
    state.chutes.cooldown = 0;
    state.chutes.objectiveComplete = false;
    buildShards();
    resetPlayer();
    pauseButton.textContent = "Pause";
    hudControls.classList.remove("hidden");
    startOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
  }

  function toggleRatchet() {
    if (!state.isRunning || state.isPaused || state.gameOver || state.chutes.objectiveComplete) return;
    state.ratchet.locked = !state.ratchet.locked;
    state.ratchet.tutorialDone = true;
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function findHoveredNode(mx, my) {
    return state.capstanNodes.findIndex(
      (node) => Math.hypot(mx - node.x, my - node.y) <= node.r + 8
    );
  }

  function handleMouseMove(e) {
    if (!state.isRunning) return;
    const { x, y } = getCanvasCoords(e);
    state.ratchet.hoveredNode = findHoveredNode(x, y);
    canvas.style.cursor = state.ratchet.hoveredNode !== -1 ? "pointer" : "default";
  }

  let mouseDownTime = 0;

  function handleMouseDown(e) {
    if (!state.isRunning || state.isPaused) return;
    mouseDownTime = performance.now();
    const { x, y } = getCanvasCoords(e);
    const idx = findHoveredNode(x, y);
    if (idx === 0) state.chains.mouseHaulDir = -1;
    if (idx === 1) state.chains.mouseHaulDir = 1;
  }

  function handleMouseUp() {
    state.chains.mouseHaulDir = 0;
  }

  function handleMouseClick(e) {
    if (!state.isRunning || state.isPaused) return;
    const heldMs = performance.now() - mouseDownTime;
    // Quick click toggles ratchet; holding >= 200ms only hauls
    if (heldMs < 200 && findHoveredNode(getCanvasCoords(e).x, getCanvasCoords(e).y) !== -1) {
      toggleRatchet();
    }
  }

  function handleKeyDown(e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "KeyQ") keys.haulLeft = true;
    if (e.code === "KeyC") keys.haulRight = true;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      keys.jump = true;
      if (state.isRunning) e.preventDefault();
    }
    if ((e.code === "KeyE" || e.code === "KeyR") && !e.repeat) {
      toggleRatchet();
    }
    if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
      togglePause();
    }
    if (e.code === "KeyF" && !e.repeat && state.isRunning) {
      startGame(state.level);
    }
    if (e.code === "Enter" && state.gameOver) {
      startGame(state.level);
    } else if (e.code === "Enter" && state.chutes.objectiveComplete) {
      startGame(state.level === 1 ? 2 : 1);
    }
  }

  function handleKeyUp(e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "KeyQ") keys.haulLeft = false;
    if (e.code === "KeyC") keys.haulRight = false;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      keys.jump = false;
    }
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  canvas.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mousedown", handleMouseDown);
  window.addEventListener("mouseup", handleMouseUp);
  canvas.addEventListener("click", handleMouseClick);
  startButton.addEventListener("click", () => startGame(1));
  continueButton.addEventListener("click", () => startGame(state.level === 1 ? 2 : 1));
  victoryRestartButton.addEventListener("click", () => startGame(state.level));
  retryButton.addEventListener("click", () => startGame(state.level));
  menuRestartButton.addEventListener("click", () => startGame(1));
  pauseButton.addEventListener("click", togglePause);
  hudRestartButton.addEventListener("click", () => startGame(state.level));
  resumeButton.addEventListener("click", togglePause);
  pauseRestartButton.addEventListener("click", () => startGame(state.level));

  resizeCanvas();
  requestAnimationFrame(gameLoop);
})();
