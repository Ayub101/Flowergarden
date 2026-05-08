const canvas = document.getElementById("gardenCanvas");
const ctx = canvas.getContext("2d", { alpha: false });
const startButton = document.getElementById("startButton");
const soundToggle = document.getElementById("soundToggle");
const newBloom = document.getElementById("newBloom");
const tempoToggle = document.getElementById("tempoToggle");
const volumeRange = document.getElementById("volumeRange");
const gardenMood = document.getElementById("gardenMood");

const TAU = Math.PI * 2;
const DPR_LIMIT = 2;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let width = 0;
let height = 0;
let dpr = 1;
let flowers = [];
let petals = [];
let motes = [];
let ripples = [];
let lastTime = performance.now();
let breezeMode = 1;
let audioReady = false;
let musicPlaying = false;
let audio = null;

const palettes = [
  ["#ff6f91", "#ffd166", "#fff1a8"],
  ["#7bd88f", "#6bd3ff", "#f9f7d9"],
  ["#ff9f68", "#fff275", "#ffe2c2"],
  ["#c9a4ff", "#ff8fab", "#fff7ad"],
  ["#f45b69", "#55dde0", "#f7ede2"],
  ["#f6bd60", "#84dcc6", "#fefae0"]
];

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, DPR_LIMIT);
  width = Math.floor(window.innerWidth);
  height = Math.floor(window.innerHeight);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedGarden();
}

function seedGarden() {
  const count = clamp(Math.round(width / 78), 7, 17);
  flowers = Array.from({ length: count }, (_, index) => {
    const spread = width / Math.max(count - 1, 1);
    return makeFlower(
      clamp(spread * index + rand(-spread * 0.28, spread * 0.28), 30, width - 30),
      rand(height * 0.54, height * 0.88),
      true
    );
  });

  petals = Array.from({ length: Math.round(count * 2.2) }, () => makePetal(rand(0, width), rand(-height, height)));
  motes = Array.from({ length: clamp(Math.round(width / 36), 14, 42) }, () => ({
    x: rand(0, width),
    y: rand(height * 0.18, height * 0.9),
    r: rand(0.7, 2.2),
    phase: rand(0, TAU),
    speed: rand(0.12, 0.45),
    hue: Math.random() > 0.55 ? "#ffe58a" : "#b8fff1"
  }));
}

function makeFlower(x, groundY, mature = false) {
  const size = rand(28, 62) * clamp(width / 900, 0.78, 1.16);
  const stem = rand(height * 0.18, height * 0.38);
  const palette = palettes[Math.floor(rand(0, palettes.length))];
  return {
    x,
    groundY,
    stem,
    size,
    palette,
    petals: Math.floor(rand(7, 12)),
    tilt: rand(-0.35, 0.35),
    phase: rand(0, TAU),
    sway: rand(0.7, 1.55),
    bloom: mature ? rand(0.72, 1) : 0,
    bloomSpeed: rand(0.12, 0.28),
    leafSide: Math.random() > 0.5 ? 1 : -1,
    seed: Math.random()
  };
}

function makePetal(x = rand(0, width), y = rand(-100, -10)) {
  const palette = palettes[Math.floor(rand(0, palettes.length))];
  return {
    x,
    y,
    size: rand(5, 13),
    drift: rand(-18, 18),
    fall: rand(14, 34),
    spin: rand(-1.4, 1.4),
    angle: rand(0, TAU),
    color: palette[Math.floor(rand(0, 2))],
    phase: rand(0, TAU),
    alpha: rand(0.46, 0.86)
  };
}

function addBloom(x = rand(60, width - 60), y = rand(height * 0.58, height * 0.88)) {
  flowers.push(makeFlower(x, y));
  if (flowers.length > 24) {
    flowers.shift();
  }
  for (let i = 0; i < 8; i += 1) {
    petals.push(makePetal(x + rand(-40, 40), y - rand(160, 300)));
  }
  playPluck();
}

function drawBackground(time) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#13243d");
  sky.addColorStop(0.38, "#38536d");
  sky.addColorStop(0.66, "#7f9079");
  sky.addColorStop(1, "#13281f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.78;
  const moonX = width * 0.77 + Math.sin(time * 0.04) * 9;
  const moonY = height * 0.18 + Math.cos(time * 0.05) * 5;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, Math.min(width, height) * 0.22);
  moonGlow.addColorStop(0, "rgba(255, 242, 186, 0.78)");
  moonGlow.addColorStop(0.18, "rgba(255, 226, 148, 0.24)");
  moonGlow.addColorStop(1, "rgba(255, 226, 148, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, Math.min(width, height) * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff3bd";
  ctx.beginPath();
  ctx.arc(moonX, moonY, clamp(width * 0.026, 18, 34), 0, TAU);
  ctx.fill();
  const crescent = ctx.createLinearGradient(0, moonY - 40, 0, moonY + 40);
  crescent.addColorStop(0, "#13243d");
  crescent.addColorStop(1, "#243852");
  ctx.fillStyle = crescent;
  ctx.beginPath();
  ctx.arc(moonX + 11, moonY - 7, clamp(width * 0.025, 17, 32), 0, TAU);
  ctx.fill();
  ctx.restore();

  drawHills(time);
}

function drawHills(time) {
  const layers = [
    { y: 0.63, color: "#314d42", amp: 18, speed: 0.16 },
    { y: 0.74, color: "#203d31", amp: 24, speed: 0.22 },
    { y: 0.84, color: "#142c22", amp: 17, speed: 0.28 }
  ];

  layers.forEach((layer, layerIndex) => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 12; x += 12) {
      const y =
        height * layer.y +
        Math.sin(x * 0.008 + time * layer.speed + layerIndex) * layer.amp +
        Math.cos(x * 0.017 - time * layer.speed) * layer.amp * 0.34;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  });
}

function drawMotes(dt, time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  motes.forEach((mote) => {
    mote.phase += dt * mote.speed;
    mote.x += Math.sin(mote.phase * 0.72) * dt * 9 * breezeMode;
    mote.y += Math.cos(mote.phase) * dt * 3;

    if (mote.x < -20) mote.x = width + 20;
    if (mote.x > width + 20) mote.x = -20;

    const flicker = 0.32 + Math.sin(time * 2.2 + mote.phase) * 0.22;
    ctx.globalAlpha = clamp(flicker, 0.12, 0.62);
    const glow = ctx.createRadialGradient(mote.x, mote.y, 0, mote.x, mote.y, mote.r * 8);
    glow.addColorStop(0, mote.hue);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r * 8, 0, TAU);
    ctx.fill();
  });
  ctx.restore();
}

function drawFlower(flower, dt, time) {
  flower.bloom = clamp(flower.bloom + dt * flower.bloomSpeed, 0, 1);
  const bloom = easeOutBack(flower.bloom);
  const sway = Math.sin(time * flower.sway + flower.phase) * 13 * breezeMode;
  const root = { x: flower.x, y: flower.groundY };
  const head = {
    x: flower.x + sway + flower.tilt * 30,
    y: flower.groundY - flower.stem
  };
  const mid = {
    x: flower.x + sway * 0.34,
    y: flower.groundY - flower.stem * 0.58
  };

  ctx.save();
  ctx.lineWidth = clamp(flower.size * 0.095, 3, 6);
  ctx.strokeStyle = "#79d17d";
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.quadraticCurveTo(mid.x, mid.y, head.x, head.y);
  ctx.stroke();

  drawLeaf(root, mid, flower.leafSide, flower.size, time + flower.seed);
  drawLeaf(root, mid, -flower.leafSide, flower.size * 0.75, time + flower.seed + 1.2);
  drawBlossom(head.x, head.y, flower, bloom, time);
  ctx.restore();
}

function drawLeaf(root, mid, side, size, time) {
  const anchorX = root.x + (mid.x - root.x) * 0.56;
  const anchorY = root.y + (mid.y - root.y) * 0.56;
  const length = size * 1.05;
  const lift = Math.sin(time * 1.3) * 4;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(side * 0.72 + lift * 0.01);
  const leafGradient = ctx.createLinearGradient(0, 0, length, 0);
  leafGradient.addColorStop(0, "#56b96a");
  leafGradient.addColorStop(1, "#b8f48c");
  ctx.fillStyle = leafGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -size * 0.42, length * 0.88, -size * 0.2, length, 0);
  ctx.bezierCurveTo(length * 0.73, size * 0.38, length * 0.24, size * 0.28, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawBlossom(x, y, flower, bloom, time) {
  const pulse = 1 + Math.sin(time * 1.7 + flower.phase) * 0.035;
  const size = flower.size * bloom * pulse;
  const petalCount = flower.petals;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.5 + flower.phase) * 0.08);
  ctx.globalAlpha = clamp(flower.bloom * 1.4, 0, 1);

  for (let i = 0; i < petalCount; i += 1) {
    const angle = (i / petalCount) * TAU;
    const petalSize = size * randStable(flower.seed + i, 0.82, 1.16);
    const reach = petalSize * 0.72;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(reach * 0.62, 0);
    ctx.scale(1, 0.62 + randStable(flower.seed + i * 2, 0, 0.18));
    const gradient = ctx.createLinearGradient(-petalSize * 0.3, 0, petalSize, 0);
    gradient.addColorStop(0, flower.palette[0]);
    gradient.addColorStop(0.62, flower.palette[1]);
    gradient.addColorStop(1, flower.palette[2]);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, petalSize * 0.42, petalSize * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const centerGradient = ctx.createRadialGradient(0, 0, size * 0.05, 0, 0, size * 0.28);
  centerGradient.addColorStop(0, "#fff7a1");
  centerGradient.addColorStop(0.56, "#ffc857");
  centerGradient.addColorStop(1, "#a15c22");
  ctx.fillStyle = centerGradient;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function randStable(seed, min, max) {
  const value = Math.sin(seed * 10000) * 43758.5453;
  return min + (value - Math.floor(value)) * (max - min);
}

function drawPetals(dt, time) {
  petals.forEach((petal) => {
    petal.phase += dt;
    petal.y += petal.fall * dt * (prefersReducedMotion ? 0.35 : 1);
    petal.x += (Math.sin(petal.phase * 1.7) * 18 + petal.drift * breezeMode) * dt;
    petal.angle += petal.spin * dt;

    if (petal.y > height + 30) {
      Object.assign(petal, makePetal(rand(0, width), rand(-80, -10)));
    }

    ctx.save();
    ctx.globalAlpha = petal.alpha;
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.angle + Math.sin(time + petal.phase) * 0.6);
    ctx.fillStyle = petal.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.size * 0.56, petal.size * 0.26, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

function drawRipples(dt) {
  ripples = ripples.filter((ripple) => ripple.life < 1);
  ripples.forEach((ripple) => {
    ripple.life += dt * 0.8;
    const radius = ripple.life * ripple.max;
    ctx.save();
    ctx.globalAlpha = (1 - ripple.life) * 0.38;
    ctx.strokeStyle = ripple.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  });
}

function tick(now) {
  const rawDt = Math.min((now - lastTime) / 1000, 0.05);
  const dt = prefersReducedMotion ? rawDt * 0.45 : rawDt;
  const time = now / 1000;
  lastTime = now;

  drawBackground(time);
  drawMotes(dt, time);
  drawPetals(dt, time);
  flowers
    .slice()
    .sort((a, b) => a.groundY - b.groundY)
    .forEach((flower) => drawFlower(flower, dt, time));
  drawRipples(dt);

  requestAnimationFrame(tick);
}

function createAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const context = new AudioContext();
  const master = context.createGain();
  const padGain = context.createGain();
  const filter = context.createBiquadFilter();
  const delay = context.createDelay(1.6);
  const feedback = context.createGain();
  const lfo = context.createOscillator();
  const lfoDepth = context.createGain();

  master.gain.value = Number(volumeRange.value) / 100;
  padGain.gain.value = 0;
  filter.type = "lowpass";
  filter.frequency.value = 920;
  filter.Q.value = 0.7;
  delay.delayTime.value = 0.38;
  feedback.gain.value = 0.28;

  lfo.frequency.value = 0.045;
  lfoDepth.gain.value = 120;
  lfo.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);
  lfo.start();

  filter.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(master);
  filter.connect(master);
  master.connect(context.destination);

  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [293.66, 349.23, 440.0, 523.25],
    [246.94, 329.63, 392.0, 587.33],
    [220.0, 293.66, 369.99, 493.88]
  ];
  const oscillators = chords[0].map((freq, index) => {
    const osc = context.createOscillator();
    const voiceGain = context.createGain();
    const detune = [-7, 4, 9, -3][index];
    osc.type = index % 2 ? "triangle" : "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    voiceGain.gain.value = 0.045;
    osc.connect(voiceGain);
    voiceGain.connect(padGain);
    osc.start();
    return { osc, voiceGain };
  });
  padGain.connect(filter);

  let chordIndex = 0;
  let chordTimer = null;
  let shimmerTimer = null;

  function setChord(nextIndex) {
    chordIndex = nextIndex % chords.length;
    const now = context.currentTime;
    oscillators.forEach(({ osc }, index) => {
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setTargetAtTime(chords[chordIndex][index], now, 0.9);
    });
  }

  function playShimmer() {
    if (!musicPlaying) return;
    const now = context.currentTime;
    const note = [659.25, 739.99, 783.99, 880, 987.77][Math.floor(rand(0, 5))];
    const osc = context.createOscillator();
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    osc.type = "sine";
    osc.frequency.value = note;
    pan.pan.value = rand(-0.72, 0.72);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
    osc.connect(gain);
    gain.connect(pan);
    pan.connect(delay);
    osc.start(now);
    osc.stop(now + 1.8);
  }

  function startLoops() {
    if (chordTimer || shimmerTimer) return;
    chordTimer = window.setInterval(() => {
      setChord(chordIndex + 1);
    }, 6200);
    shimmerTimer = window.setInterval(playShimmer, 1900);
  }

  function stopLoops() {
    window.clearInterval(chordTimer);
    window.clearInterval(shimmerTimer);
    chordTimer = null;
    shimmerTimer = null;
  }

  return {
    context,
    master,
    padGain,
    start() {
      const now = context.currentTime;
      padGain.gain.cancelScheduledValues(now);
      padGain.gain.setTargetAtTime(0.34, now, 0.9);
      startLoops();
    },
    stop() {
      const now = context.currentTime;
      padGain.gain.cancelScheduledValues(now);
      padGain.gain.setTargetAtTime(0, now, 0.3);
      stopLoops();
    },
    setVolume(value) {
      const now = context.currentTime;
      master.gain.setTargetAtTime(value, now, 0.08);
    },
    pluck() {
      if (!musicPlaying) return;
      playShimmer();
      playShimmer();
    }
  };
}

async function ensureAudio() {
  if (!audioReady) {
    audio = createAudio();
    audioReady = true;
  }
  if (audio.context.state === "suspended") {
    await audio.context.resume();
  }
}

async function toggleMusic(forceState) {
  await ensureAudio();
  musicPlaying = typeof forceState === "boolean" ? forceState : !musicPlaying;
  if (musicPlaying) {
    audio.start();
  } else {
    audio.stop();
  }
  syncMusicUi();
}

function syncMusicUi() {
  soundToggle.classList.toggle("is-active", musicPlaying);
  soundToggle.setAttribute("aria-label", musicPlaying ? "Pause music" : "Play music");
  soundToggle.setAttribute("title", musicPlaying ? "Pause music" : "Play music");
  gardenMood.textContent = musicPlaying ? "Soft bloom music" : "Evening chorus";
  startButton.classList.toggle("is-hidden", musicPlaying || audioReady);
}

function playPluck() {
  if (audioReady && audio) {
    audio.pluck();
  }
}

startButton.addEventListener("click", () => {
  toggleMusic(true);
  addBloom(width * 0.5, height * 0.78);
});

soundToggle.addEventListener("click", () => {
  toggleMusic();
});

volumeRange.addEventListener("input", () => {
  if (audioReady && audio) {
    audio.setVolume(Number(volumeRange.value) / 100);
  }
});

newBloom.addEventListener("click", () => {
  addBloom();
});

tempoToggle.addEventListener("click", () => {
  breezeMode = breezeMode === 1 ? 1.75 : breezeMode === 1.75 ? 0.55 : 1;
  tempoToggle.classList.toggle("is-active", breezeMode !== 1);
  gardenMood.textContent = breezeMode > 1 ? "Lively breeze" : breezeMode < 1 ? "Quiet breeze" : musicPlaying ? "Soft bloom music" : "Evening chorus";
});

canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (y > height * 0.48) {
    addBloom(x, y);
    ripples.push({ x, y, life: 0, max: rand(38, 84), color: "rgba(255, 233, 155, 0.85)" });
  }
});

window.addEventListener("resize", resize);
resize();
requestAnimationFrame(tick);
