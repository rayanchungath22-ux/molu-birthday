const PASSWORDS = ["2010", "2000"]; // Either 2010 or 2000 unlocks the page.

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const lockScene = $("#lockScene");
const flowerScene = $("#flowerScene");
const boardScene = $("#boardScene");
const growthScene = $("#growthScene");

let pin = "";
let audioHasStarted = false;

function updateBackgroundMuteVisibility() {
  const toggle = document.getElementById("backgroundMuteButton");
  if (!toggle) return;
  const supportedScenes = [boardScene, growthScene, document.getElementById("cakeScene")];
  const isSupportedSceneActive = supportedScenes.some(scene => scene && scene.classList.contains("active"));
  const musicModal = document.getElementById("musicModal");
  const isMusicModalOpen = !!(musicModal && musicModal.classList.contains("open"));
  const shouldShow = audioHasStarted && isSupportedSceneActive && !isMusicModalOpen;
  toggle.classList.toggle("visible", shouldShow);
  toggle.setAttribute("aria-hidden", String(!shouldShow));
}

function showScene(scene) {
  [lockScene, flowerScene, boardScene, growthScene, document.getElementById("cakeScene")].forEach(s => s && s.classList.remove("active"));
  scene.classList.add("active");
  updateBackgroundMuteVisibility();
}

function updatePin() {
  $("#pinDisplay").textContent = "•".repeat(pin.length);
}

function unlock() {
  if (PASSWORDS.includes(pin)) {
    $("#lockHint").textContent = "Unlocked.";
    lockScene.classList.add("unlocking");
    setTimeout(() => {
      showScene(flowerScene);
      startFallingFlowers();
    }, 700);
  } else {
    $("#lockHint").textContent = "That isn't the password. Try again.";
    pin = "";
    updatePin();
  }
}

$("#keypad").addEventListener("click", (e) => {
  const key = e.target.dataset.key;
  if (!key) return;

  if (key === "back") pin = pin.slice(0, -1);
  else if (pin.length < 8) pin += key;

  updatePin();
  if (pin.length === 4) setTimeout(unlock, 180);
});

function startFallingFlowers() {
  const container = $("#fallingFlowers");
  if (container.dataset.started) return;
  container.dataset.started = "true";

  // These are temporary CSS botanical silhouettes.
  // Later we'll replace them with the exact realistic flower assets you choose.
  const flowerSvg = "data:image/svg+xml," + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><radialGradient id="g"><stop stop-color="#f8d7d0"/><stop offset=".55" stop-color="#c34d5b"/><stop offset="1" stop-color="#691d2c"/></radialGradient></defs>
      <g fill="url(#g)">
        <ellipse cx="50" cy="25" rx="18" ry="30"/><ellipse cx="75" cy="50" rx="30" ry="18"/>
        <ellipse cx="50" cy="75" rx="18" ry="30"/><ellipse cx="25" cy="50" rx="30" ry="18"/>
        <ellipse cx="68" cy="32" rx="19" ry="25" transform="rotate(45 68 32)"/>
      </g><circle cx="50" cy="50" r="10" fill="#d6a25a"/>
    </svg>`);

  for (let i = 0; i < 34; i++) {
    const el = document.createElement("span");
    el.className = "falling-flower";
    el.style.setProperty("--size", `${18 + Math.random() * 48}px`);
    el.style.setProperty("--left", `${Math.random() * 100}%`);
    el.style.setProperty("--duration", `${7 + Math.random() * 9}s`);
    el.style.setProperty("--delay", `${-Math.random() * 12}s`);
    el.style.setProperty("--drift", `${-90 + Math.random() * 180}px`);
    el.style.setProperty("--flower", `url("${flowerSvg}")`);
    container.appendChild(el);
  }
}

$("#envelope").addEventListener("click", () => {
  $("#envelopeWrap").classList.add("opened");
  setTimeout(() => showScene(boardScene), 800);
});

const photos = [
  "images/photo1.jpg",
  "images/photo2.jpg",
  "images/photo3.jpg",
  "images/photo4.jpg"
];

let scratchCanvas, ctx, drawing = false;
let lastPoint = null;
let queuedPoint = null;
let scratchFrame = 0;
let scratchedDistance = 0;
let scratchRevealed = false;

function revealScratch() {
  if (scratchRevealed) return;
  scratchRevealed = true;
  const item = $$(".photo-item")[window.currentPhotoIndex];
  if (item) item.classList.add("revealed");
  scratchCanvas.style.transition = "opacity .45s ease";
  scratchCanvas.style.opacity = "0";
  drawing = false;
  lastPoint = null;
}

function drawScratchPoint(point) {
  if (!ctx || !point || scratchRevealed) return;

  if (!lastPoint) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const dx = point.x - lastPoint.x;
    const dy = point.y - lastPoint.y;
    const distance = Math.hypot(dx, dy);

    // One stroke per animation frame; no expensive point-by-point loop.
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    scratchedDistance += distance;
  }

  lastPoint = point;

  // Enough continuous scratching reveals the whole photo smoothly.
  if (scratchedDistance > 5200) revealScratch();
}

function processScratchFrame() {
  scratchFrame = 0;
  if (drawing && queuedPoint) {
    const p = queuedPoint;
    queuedPoint = null;
    drawScratchPoint(p);
  }
}

function requestScratchFrame(point) {
  queuedPoint = point;
  if (!scratchFrame) scratchFrame = requestAnimationFrame(processScratchFrame);
}

function openScratch(index) {
  window.currentPhotoIndex = index;
  $("#scratchModal").classList.add("open");
  $("#scratchImage").src = photos[index];
  $("#scratchCaption").textContent = $$(".photo-item")[index].querySelector(".caption").textContent;

  scratchCanvas = $("#scratchCanvas");
  ctx = scratchCanvas.getContext("2d", { alpha: true });
  const rect = scratchCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  scratchCanvas.width = Math.round(rect.width * dpr);
  scratchCanvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.globalCompositeOperation = "source-over";
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, "#b98283");
  gradient.addColorStop(.5, "#81555a");
  gradient.addColorStop(1, "#603b40");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);

  // Small paper-like texture, generated once.
  ctx.fillStyle = "rgba(255,255,255,.08)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(Math.random() * rect.width, Math.random() * rect.height, 1, 1);
  }

  ctx.globalCompositeOperation = "destination-out";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 36;

  scratchCanvas.style.opacity = "1";
  scratchRevealed = false;
  scratchedDistance = 0;
  drawing = false;
  lastPoint = null;
  queuedPoint = null;

  // Allow reopening a previously revealed card without losing the image.
  $$(".photo-item").forEach((item, i) => {
    if (i !== index) return;
    item.classList.remove("revealed");
  });
}

function pointerPosition(e) {
  const rect = scratchCanvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

$$(".photo-item").forEach((item, index) => {
  item.addEventListener("click", () => openScratch(index));
});

$("#scratchCanvas").addEventListener("pointerdown", (e) => {
  drawing = true;
  lastPoint = null;
  queuedPoint = pointerPosition(e);
  scratchCanvas.setPointerCapture?.(e.pointerId);
  e.preventDefault();
  requestScratchFrame(queuedPoint);
});

$("#scratchCanvas").addEventListener("pointermove", (e) => {
  if (!drawing) return;
  requestScratchFrame(pointerPosition(e));
  e.preventDefault();
});

function stopScratch(e) {
  drawing = false;
  queuedPoint = null;
  lastPoint = null;
  if (e?.pointerId != null) {
    try { scratchCanvas.releasePointerCapture?.(e.pointerId); } catch (_) {}
  }
}

$("#scratchCanvas").addEventListener("pointerup", stopScratch);
$("#scratchCanvas").addEventListener("pointercancel", stopScratch);
$("#scratchCanvas").addEventListener("pointerleave", (e) => {
  if (drawing && e.buttons === 0) stopScratch(e);
});

$("#letterItem").addEventListener("click", () => $("#letterModal").classList.add("open"));
$("#musicItem").addEventListener("click", () => {
  $("#musicModal").classList.add("open");
  updateBackgroundMuteVisibility();
});

$("#nextButton").addEventListener("click", () => {
  showScene(growthScene);
  const frame = $("#plantFrame");
  // Load the supplied plant only when the final page is reached, so its
  // original onload animation begins from the start every time.
  frame.src = "plant/index.html?bloom=" + Date.now();
  // The cake invitation appears after the plant has had time to bloom.
  const cakeBtn = document.getElementById("goCakeButton");
  if (cakeBtn) {
    cakeBtn.classList.remove("visible");
    setTimeout(() => cakeBtn.classList.add("visible"), 7800);
  }
});

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove("open");
  // Dismissing the player hides its controls but leaves the song playing
  // in the background while the birthday scenes continue.
  if (modal.id === "musicModal") updateBackgroundMuteVisibility();
}

$$(".close-modal").forEach(btn => {
  btn.addEventListener("click", () => {
    closeModal(document.getElementById(btn.dataset.close));
  });
});

$$(".modal").forEach(modal => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal(modal);
  });
});

const audio = $("#audio");
const playButton = $("#playButton");
const previousButton = $("#prevButton");
const nextSongButton = $("#nextSongButton");
const muteButton = $("#muteButton");
const backgroundMuteButton = $("#backgroundMuteButton");

function updateMuteButtons() {
  [muteButton, backgroundMuteButton].forEach(button => {
    if (!button) return;
    button.classList.toggle("is-muted", audio.muted);
    const label = audio.muted ? "Unmute background music" : "Mute background music";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(audio.muted));
  });
}

function toggleAudioMute() {
  audio.muted = !audio.muted;
  updateMuteButtons();
}

if (muteButton) muteButton.addEventListener("click", toggleAudioMute);
if (backgroundMuteButton) backgroundMuteButton.addEventListener("click", toggleAudioMute);
updateMuteButtons();
const tracks = Array.from({ length: 7 }, (_, i) => ({
  title: `Song ${i + 1}`,
  artist: `Track ${i + 1} of 7`,
  src: `audio/song${i + 1}.mp3`
}));
let currentTrack = 0;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function updateTrackLabels() {
  const track = tracks[currentTrack];
  $("#songTitle").textContent = track.title;
  $("#songArtist").textContent = track.artist;
  $("#trackCount").textContent = `SONG ${currentTrack + 1} OF ${tracks.length}`;
  const boardTitle = $("#boardSongTitle");
  if (boardTitle) boardTitle.textContent = track.title;
}

function loadTrack(index, autoplay = false) {
  currentTrack = (index + tracks.length) % tracks.length;
  audio.pause();
  audio.src = tracks[currentTrack].src;
  audio.load();
  $("#progress").value = 0;
  $("#currentTime").textContent = "0:00";
  $("#totalTime").textContent = "0:00";
  playButton.textContent = "PLAY";
  updateTrackLabels();
  if (autoplay) {
    audio.play().then(() => {
      playButton.textContent = "PAUSE";
    }).catch(() => {
      playButton.textContent = "PLAY";
    });
  }
}

playButton.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().then(() => {
      playButton.textContent = "PAUSE";
    }).catch(() => {
      playButton.textContent = "PLAY";
      $("#songArtist").textContent = "Add song1.mp3–song7.mp3 to the audio folder";
    });
  } else {
    audio.pause();
    playButton.textContent = "PLAY";
  }
});

previousButton.addEventListener("click", () => loadTrack(currentTrack - 1, !audio.paused));
nextSongButton.addEventListener("click", () => loadTrack(currentTrack + 1, !audio.paused));
audio.addEventListener("ended", () => loadTrack(currentTrack + 1, true));
audio.addEventListener("play", () => {
  playButton.textContent = "PAUSE";
  audioHasStarted = true;
  updateBackgroundMuteVisibility();
});
audio.addEventListener("pause", () => { playButton.textContent = "PLAY"; });
audio.addEventListener("loadedmetadata", () => {
  $("#totalTime").textContent = formatTime(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  $("#progress").value = (audio.currentTime / audio.duration) * 100;
  $("#currentTime").textContent = formatTime(audio.currentTime);
  $("#totalTime").textContent = formatTime(audio.duration);
});
$("#progress").addEventListener("input", (e) => {
  if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration;
});
loadTrack(0, false);

// The final scene is opened with the visible NEXT button.

updatePin();

/* =========================================================
   SCENE 5 — CAKE CUTTING INTERACTION
   ========================================================= */
const cakeScene = document.getElementById('cakeScene');
const cakeStage = document.getElementById('cakeStage');
let cakeSwipeStart = null;
let cakeCutDone = false;

function openCakeScene(){
  showScene(cakeScene);
  cakeScene.classList.remove('cut','ready');
  cakeCutDone = false;
  const msg = document.getElementById('cakeMessage');
  if(msg) msg.style.animation = 'none';
  requestAnimationFrame(()=>{
    if(msg){ msg.offsetHeight; msg.style.animation = ''; }
  });
  setTimeout(()=>cakeScene.classList.add('ready'), 900);
}

// The button on the flower page is injected here so the existing plant scene stays untouched.
const cutButton = document.createElement('button');
cutButton.id = 'goCakeButton';
cutButton.className = 'go-cake-button';
cutButton.type = 'button';
cutButton.textContent = "LET'S CUT THE CAKE";
cutButton.addEventListener('click', openCakeScene);
const growthSceneEl = document.getElementById('growthScene');
if(growthSceneEl) growthSceneEl.appendChild(cutButton);

function finishCakeCut(){
  if(cakeCutDone) return;
  cakeCutDone = true;
  cakeScene.classList.add('cut','ready');
  document.getElementById('cakeInstruction').textContent = 'A little wish, a little celebration, just for you.';
}

function cakePoint(e){
  const r = cakeStage.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
}
cakeStage.addEventListener('pointerdown', e=>{
  if(cakeCutDone) return;
  cakeSwipeStart=cakePoint(e);
  cakeStage.setPointerCapture?.(e.pointerId);
  e.preventDefault();
});
cakeStage.addEventListener('pointerup', e=>{
  if(cakeCutDone || !cakeSwipeStart) return;
  const end=cakePoint(e);
  const dx=end.x-cakeSwipeStart.x;
  const dy=end.y-cakeSwipeStart.y;
  // Require a clear horizontal swipe across most of the cake.
  if(Math.abs(dx)>Math.max(130, cakeStage.clientWidth*.38) && Math.abs(dx)>Math.abs(dy)*1.35) finishCakeCut();
  cakeSwipeStart=null;
});
cakeStage.addEventListener('pointercancel',()=>cakeSwipeStart=null);

document.getElementById('cakeBackButton').addEventListener('click',()=>{
  showScene(growthScene);
  document.getElementById('cakeScene').classList.remove('cut');
});

const backToMemoriesButton = document.getElementById("backToMemoriesButton");
if (backToMemoriesButton) {
  backToMemoriesButton.addEventListener("click", () => showScene(boardScene));
}

const finalLetterButton = document.getElementById("finalLetterButton");
if (finalLetterButton) finalLetterButton.addEventListener("click", () => document.getElementById("finalLetterModal").classList.add("open"));
