function degToRad(d){ return d*Math.PI/180; }
function tanDeg(d){ return Math.tan(degToRad(d)); }
function clamp(x,a,b){ return Math.max(a, Math.min(b, x)); }

const intro = document.getElementById("intro");
const startAR = document.getElementById("startAR");

const thetaDisplay = document.getElementById("thetaDisplay");
const tanDisplay   = document.getElementById("tanDisplay");
const shadowDisplay= document.getElementById("shadowDisplay");

const demoBtn = document.getElementById("demoBtn");
const syncBtn = document.getElementById("syncBtn");
const captureBtn = document.getElementById("captureBtn");

const sun = document.getElementById("sun");
const sunGlow1 = document.getElementById("sunGlow1");
const sunGlow2 = document.getElementById("sunGlow2");
const flare1 = document.getElementById("flare1");
const flare2 = document.getElementById("flare2");

const shadow = document.getElementById("shadow");
const sky = document.getElementById("sky");
const light = document.getElementById("sunLight");

const dataText = document.getElementById("dataText");
const qatarLogo = document.getElementById("qatarLogo");
const cameraRig = document.getElementById("cameraRig");

/* ====== Initial theta from URL ====== */
const urlParams = new URLSearchParams(location.search);
let theta = Number(urlParams.get("theta") || 45);

/* ====== Mode flags ====== */
let demoMode = false;
let liveSync = true;

/* ====== Soft audio cue (no external files) ====== */
let audioEnabled = true;
let audioCtx = null;
function ensureAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === "suspended") audioCtx.resume().catch(()=>{});
}
function tinyTone(freq=300, dur=0.18, gain=0.02){
  if(!audioEnabled) return;
  try{
    ensureAudio();
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t+dur+0.02);
  }catch(_){}
}

/* ====== Gradient shadow texture (canvas -> dataURL) ====== */
function makeShadowTexture(){
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const x = c.getContext("2d");

  const g = x.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.35, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0.02)");
  x.fillStyle = g;
  x.fillRect(0,0,c.width,c.height);

  // blur-ish stripes
  x.fillStyle = "rgba(0,0,0,0.06)";
  for(let i=0;i<12;i++){
    x.fillRect(i*42, 0, 16, c.height);
  }
  return c.toDataURL("image/png");
}
const shadowTex = makeShadowTexture();
shadow.setAttribute("material", `shader:flat; src:${shadowTex}; transparent:true; opacity:0.55`);

/* ====== Intro ====== */
startAR.addEventListener("click", ()=>{
  intro.style.display = "none";
  tinyTone(520, 0.16, 0.02);
});

/* ====== Buttons ====== */
demoBtn.addEventListener("click", ()=>{
  demoMode = !demoMode;
  demoBtn.textContent = demoMode ? "⏹ إيقاف Demo" : "🎬 Demo يوم كامل";
  tinyTone(880, 0.12, 0.02);
});

syncBtn.addEventListener("click", ()=>{
  liveSync = !liveSync;
  syncBtn.textContent = liveSync ? "🔄 Sync: Live" : "🔄 Sync: Off";
  tinyTone(660, 0.12, 0.02);
});

captureBtn.addEventListener("click", ()=>{
  try{
    const canvas = document.querySelector("canvas");
    if(!canvas) return;
    const a = document.createElement("a");
    a.download = `miqat_ar_theta-${Math.round(theta)}.png`;
    a.href = canvas.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    a.remove();
    tinyTone(980, 0.10, 0.02);
  }catch(_){}
});

/* ====== Visual mapping ====== */
function setSky(theta){
  if(theta > 55){
    sky.setAttribute("color", "#87CEEB"); // day
  }else if(theta > 30){
    sky.setAttribute("color", "#FFB347"); // afternoon
  }else{
    sky.setAttribute("color", "#2c3e50"); // sunset
  }
}
function setSun(theta){
  const isSunset = theta < 20;
  sun.setAttribute("color", isSunset ? "#FF8A3D" : "#FFD27F");

  // glow increases at sunset
  sunGlow1.setAttribute("material", `shader:flat; color:${isSunset ? "#FF8A3D" : "#FFD27F"}; opacity:${isSunset ? 0.35 : 0.25}`);
  sunGlow2.setAttribute("material", `shader:flat; color:${isSunset ? "#FF8A3D" : "#FFD27F"}; opacity:${isSunset ? 0.14 : 0.08}`);

  sunGlow1.setAttribute("radius", isSunset ? "0.38" : "0.30");
  sunGlow2.setAttribute("radius", isSunset ? "0.72" : "0.58");

  flare1.setAttribute("opacity", isSunset ? "0.42" : "0.32");
  flare2.setAttribute("opacity", isSunset ? "0.30" : "0.22");
}

let lastTheta = theta;

/* ====== Update scene ====== */
function updateScene(newTheta){
  theta = clamp(newTheta, 5, 80);

  // KPIs
  const h = 1.8; // meters (visual)
  const tVal = tanDeg(theta);
  const sVal = h / tVal;

  thetaDisplay.textContent = String(Math.round(theta));
  tanDisplay.textContent = tVal.toFixed(2);
  shadowDisplay.textContent = sVal.toFixed(2);

  dataText.setAttribute("value", `θ: ${Math.round(theta)}° | tan: ${tVal.toFixed(2)} | s: ${sVal.toFixed(2)}م`);

  // Sun position: RIGHT -> LEFT
  const x = 1.1 - (theta/80)*2.2;     // 1.1 .. -1.1
  const y = 0.35 + (theta/80)*1.55;  // 0.35 .. 1.9 (higher with bigger theta)
  const z = -0.6;

  sun.setAttribute("position", `${x} ${y} ${z}`);
  sunGlow1.setAttribute("position", `${x} ${y} ${z}`);
  sunGlow2.setAttribute("position", `${x} ${y} ${z}`);
  flare1.setAttribute("position", `${x} ${y} ${z-0.01}`);
  flare2.setAttribute("position", `${x} ${y} ${z-0.02}`);

  // Light intensity / direction
  light.setAttribute("position", `${x} ${y} 0.6`);
  light.setAttribute("intensity", clamp(theta/60, 0.25, 1.35));

  // Sky
  setSky(theta);

  // Sun styling
  setSun(theta);

  // Shadow direction: opposite sun x
  const dir = x > 0 ? -1 : 1;

  // Shadow length
  const shadowLen = clamp(sVal * 0.85, 0.5, 2.6);
  shadow.setAttribute("height", shadowLen.toFixed(2));
  shadow.setAttribute("width", "0.65");
  shadow.setAttribute("position", `${dir*0.95} 0.02 0.85`);
  shadow.setAttribute("rotation", `-90 0 ${dir*25}`);

  // Shadow opacity changes a bit
  shadow.setAttribute("material", `shader:flat; src:${shadowTex}; transparent:true; opacity:${clamp(0.72 - theta/120, 0.20, 0.72)}`);

  // tiny sound cue عند قطع الغروب
  if(theta < 20 && lastTheta >= 20){
    tinyTone(320, 0.22, 0.02);
  }
  lastTheta = theta;
}

/* ====== Demo loop ====== */
let demoTheta = theta;
function tick(){
  // floating logo + cinematic camera drift
  const t = performance.now() * 0.001;
  qatarLogo.setAttribute("position", `0 ${2.85 + Math.sin(t)*0.12} 0`);
  qatarLogo.setAttribute("rotation", `0 ${t*35} 0`);
  cameraRig.setAttribute("rotation", `0 ${Math.sin(t*0.35)*2.2} 0`);

  if(demoMode){
    demoTheta += 0.45;
    if(demoTheta > 80) demoTheta = 5;
    updateScene(demoTheta);
  }else if(liveSync){
    const live = localStorage.getItem("miqat_theta_live");
    if(live){
      const lv = Number(live);
      if(Number.isFinite(lv)) updateScene(lv);
    }
  }

  requestAnimationFrame(tick);
}

/* ====== Init ====== */
updateScene(theta);
requestAnimationFrame(tick);