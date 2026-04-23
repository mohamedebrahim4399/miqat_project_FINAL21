/* ====== Helpers ====== */
const $ = (q, el=document) => el.querySelector(q);
const $$ = (q, el=document) => Array.from(el.querySelectorAll(q));

function degToRad(d){ return d*Math.PI/180; }
function tanDeg(d){ return Math.tan(degToRad(d)); }
function clamp(x,a,b){ return Math.max(a, Math.min(b, x)); }

/* ====== Soft Sound (optional) ====== */
let audioEnabled = true;
let audioCtx = null;
function ensureAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === "suspended") audioCtx.resume().catch(()=>{});
}
function clickSoft(freq=880, dur=0.08, gain=0.03){
  if(!audioEnabled) return;
  try{
    ensureAudio();
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + dur + 0.01);
  }catch(_){}
}

/* ====== Navigation ====== */
const screens = $$(".screen");
const homeScreen = $("#homeScreen");
const stepLabel = $("#stepLabel");
const topbar = $("#topbar");

let current = "home"; // "home" or slide index number

function setActiveScreen(nameOrIndex){
  // nameOrIndex: "home" or number
  screens.forEach(s => s.classList.remove("active"));

  if(nameOrIndex === "home"){
    homeScreen.classList.add("active");
    stepLabel.textContent = "الرئيسية";
    current = "home";
    window.scrollTo({top:0, behavior:"smooth"});
    clickSoft(920, 0.06, 0.02);
    return;
  }

  const idx = Number(nameOrIndex);
  const target = screens.find(s => s.dataset.screen === "slide" && Number(s.dataset.index) === idx);
  if(target){
    target.classList.add("active");
    stepLabel.textContent = `${idx} / 8`;
    current = idx;
    window.scrollTo({top:0, behavior:"smooth"});
    clickSoft(880, 0.08, 0.03);
  }
}

function next(){
  if(current === "home") return setActiveScreen(1);
  if(Number(current) < 8) setActiveScreen(Number(current)+1);
}
function prev(){
  if(current === "home") return;
  if(Number(current) > 1) setActiveScreen(Number(current)-1);
  else setActiveScreen("home");
}

/* Buttons */
$("#homeBtn").addEventListener("click", ()=> setActiveScreen("home"));
$("#nextBtn").addEventListener("click", next);
$("#prevBtn").addEventListener("click", prev);
$("#backHome")?.addEventListener("click", ()=> setActiveScreen("home"));

/* Presentation mode + Fullscreen */
function toggleMode(){
  document.body.classList.toggle("presentation");
  clickSoft(740, 0.08, 0.03);
}
$("#modeBtn").addEventListener("click", toggleMode);

async function toggleFullscreen(){
  try{
    if(!document.fullscreenElement){
      await document.documentElement.requestFullscreen();
    }else{
      await document.exitFullscreen();
    }
  }catch(_){}
}
$("#fsBtn").addEventListener("click", toggleFullscreen);

document.addEventListener("keydown", (e)=>{
  const k = e.key.toLowerCase();
  if(k === "arrowright" || k === "n") next();
  if(k === "arrowleft"  || k === "p") prev();
  if(k === "m") toggleMode();
  if(k === "f") toggleFullscreen();
  if(k === "escape" && document.body.classList.contains("presentation")){
    document.body.classList.remove("presentation");
  }
});

/* Sound toggle */
$("#soundBtn").addEventListener("click", ()=>{
  audioEnabled = !audioEnabled;
  $("#soundBtn").textContent = `الصوت: ${audioEnabled ? "تشغيل" : "إيقاف"}`;
  clickSoft(660, 0.06, 0.02);
});

/* ====== AR button (open) ====== */
function openAR(){
  // افتح AR مع تمرير θ الحالي كقيمة أولية (اختياري)
  const theta = Number($("#theta")?.value || 45);
  window.open(`ar.html?theta=${encodeURIComponent(theta)}`, "_blank");
  clickSoft(980, 0.08, 0.03);
}
$("#arBtn").addEventListener("click", openAR);
$("#openAR2").addEventListener("click", openAR);
$("#openAR3").addEventListener("click", openAR);
$("#demoARHint").addEventListener("click", ()=>{
  alert("داخل صفحة AR اضغط زر 🎬 Demo لعرض يوم كامل تلقائيًا.");
});


/* ====== Mindmap Image Labels (Home) ====== */
function initMindmapImage(){
  const stage = $("#mindmapStage");
  const overlay = $("#mindmapOverlay");
  if(!stage || !overlay) return;

  function clear(){ overlay.innerHTML = ""; }

  const items = [
    { key:"angles",  label:"الهندسة والزاويا",    goto:1, cx:20.0, cy:19.0, lx:25.0, ly:17.5 },
    { key:"islamic", label:"التربية الإسلامية",   goto:6, cx:70.5, cy:20.0, lx:75.0, ly:19.0 },
    { key:"tri",     label:"حساب المثلثات",      goto:3, cx:24.0, cy:46.0, lx:23.5, ly:46.0 },
    { key:"day",     label:"مراحل اليوم",        goto:4, cx:75.5, cy:47.0, lx:75.0, ly:47.0 },
    { key:"integ",   label:"التكامل بين المواد", goto:7, cx:34.0, cy:72.0, lx:26.0, ly:79.0 },
    { key:"ar",      label:"الواقع المعزز (AR)", goto:"ar", cx:74.0, cy:76.0, lx:75.0, ly:77.0 },
  ];

  function pctX(p){ return (p/100) * stage.clientWidth; }
  function pctY(p){ return (p/100) * stage.clientHeight; }

  function build(){
    clear();
    items.forEach(it=>{
      const cx = pctX(it.cx), cy = pctY(it.cy);
      const lx = pctX(it.lx), ly = pctY(it.ly);

      // line
      const line = document.createElement("div");
      line.className = "mmLeader";
      const dx = lx - cx, dy = ly - cy;
      const L = Math.max(40, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx) * 180/Math.PI;
      line.style.left = cx + "px";
      line.style.top  = cy + "px";
      line.style.width = L + "px";
      line.style.transform = `rotate(${ang}deg)`;

      // button
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mmLabelBtn";
      btn.style.left = lx + "px";
      btn.style.top  = ly + "px";
      const dot = document.createElement("span");
      dot.className = "mmDot";
      const txt = document.createElement("span");
      txt.textContent = it.label;
      btn.appendChild(dot);
      btn.appendChild(txt);

      btn.addEventListener("click", (e)=>{
        e.preventDefault();
        e.stopPropagation();
        if(it.goto === "ar"){ openAR(); return; }
        setActiveScreen(Number(it.goto));
      });

      overlay.appendChild(line);
      overlay.appendChild(btn);
    });
  }

  build();
  window.addEventListener("resize", build);
}


/* ====== Simulation (Canvas) ====== */
const canvas = $("#simCanvas");
const ctx = canvas.getContext("2d");

const thetaSlider = $("#theta");
const hSlider = $("#h");
const thetaLabel = $("#thetaLabel");
const hLabel = $("#hLabel");
const tanV = $("#tanV");
const shadowV = $("#shadowV");
const insightV = $("#insightV");

const shotsBody = $("#shotsBody");
const snapBtn = $("#snapBtn");
const clearTableBtn = $("#clearTableBtn");
const resetBtn = $("#resetBtn");
const shotBtn = $("#shotBtn");

const kTheta = $("#kTheta");
const kTan = $("#kTan");
const kShadow = $("#kShadow");

let shotsCount = 0;
let simAuto = false;
let simAutoTimer = null;

function insight(theta){
  if(theta >= 60) return "الشمس عالية → ظل قصير";
  if(theta >= 35) return "توازن واضح";
  if(theta >= 15) return "الظل يزداد";
  return "قريب من الغروب → ظل طويل جدًا";
}

function compute(theta, h){
  const t = tanDeg(theta);
  const s = h / t;
  return {t,s};
}

function skyColor(theta){
  // Gradient-like stop selection
  if(theta > 55) return {top:"#8fd3ff", mid:"#d7f2ff", bot:"#ffffff"};
  if(theta > 30) return {top:"#ffcc7a", mid:"#ffe7b7", bot:"#ffffff"};
  return {top:"#2c3e50", mid:"#3b5168", bot:"#ffffff"};
}

function draw(theta, h){
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0,0,W,H);

  // Sky gradient
  const sc = skyColor(theta);
  const gSky = ctx.createLinearGradient(0,0,0,H);
  gSky.addColorStop(0, sc.top);
  gSky.addColorStop(0.55, sc.mid);
  gSky.addColorStop(1, sc.bot);
  ctx.fillStyle = gSky;
  ctx.fillRect(0,0,W,H);

  const groundY = 400;
  const baseX = 560;
  const scale = 150;

  // Sun moves RIGHT->LEFT across day (theta as altitude)
  // x: map theta 80->left? We'll use: theta small => sun near horizon (right), theta big => more left (simulate travel)
  const x = 860 - (theta/80)*760;   // 860 .. 100
  const y = 110 + (1 - theta/80)*220; // 110..330 (higher when theta big? invert)
  // Correct: when theta big, sun should be higher => y smaller
  const sunY = 330 - (theta/80)*240; // 330..90
  const sunX = x;

  // Sun glow
  const glowR = theta < 20 ? 80 : 55;
  const gradSun = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, glowR);
  gradSun.addColorStop(0, theta < 20 ? "rgba(255,140,60,0.55)" : "rgba(255,210,120,0.45)");
  gradSun.addColorStop(1, "rgba(255,210,120,0.0)");
  ctx.fillStyle = gradSun;
  ctx.beginPath(); ctx.arc(sunX, sunY, glowR, 0, Math.PI*2); ctx.fill();

  // Sun disk
  ctx.fillStyle = theta < 20 ? "#FF8A3D" : "#FFD27F";
  ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI*2); ctx.fill();

  // Ground line
  ctx.strokeStyle = "#191919";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(60, groundY);
  ctx.lineTo(W-60, groundY);
  ctx.stroke();

  // Object (tower silhouette)
  const objHpx = h*scale;
  ctx.strokeStyle = "#5A0019";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(baseX, groundY);
  ctx.lineTo(baseX, groundY-objHpx);
  ctx.stroke();

  // little cap
  ctx.fillStyle = "#D4AF37";
  ctx.beginPath();
  ctx.arc(baseX, groundY-objHpx, 7, 0, Math.PI*2);
  ctx.fill();

  // Shadow
  const {t,s} = compute(theta,h);
  const shadowPx = clamp(s*scale, 0, 620);

  // gradient shadow (soft)
  const shG = ctx.createLinearGradient(baseX, groundY, baseX-shadowPx, groundY);
  shG.addColorStop(0, "rgba(0,0,0,0.55)");
  shG.addColorStop(1, "rgba(0,0,0,0.05)");
  ctx.strokeStyle = shG;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(baseX, groundY);
  ctx.lineTo(baseX-shadowPx, groundY);
  ctx.stroke();

  // Ray
  ctx.strokeStyle = "rgba(212,175,55,0.85)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sunX, sunY);
  ctx.lineTo(baseX, groundY-objHpx);
  ctx.stroke();

  // HUD labels
  ctx.fillStyle = "#191919";
  ctx.font = "900 22px Cairo, Arial";
  ctx.fillText("θ", baseX-10, groundY-92);
  ctx.font = "900 16px Cairo, Arial";
  ctx.fillText("الظل", baseX - shadowPx/2 - 20, groundY + 38);
  ctx.fillText("h", baseX + 16, groundY - objHpx/2);

  // small fog overlay near sunset
  if(theta < 25){
    const fog = ctx.createLinearGradient(0,0,0,H);
    fog.addColorStop(0, "rgba(255,180,90,0.00)");
    fog.addColorStop(0.55, "rgba(255,180,90,0.08)");
    fog.addColorStop(1, "rgba(255,180,90,0.14)");
    ctx.fillStyle = fog;
    ctx.fillRect(0,0,W,H);
  }
}

function updateSim(play=true){
  const theta = Number(thetaSlider.value);
  const h = Number(hSlider.value)/100;

  thetaLabel.textContent = `${theta}°`;
  hLabel.textContent = `${h.toFixed(2)} م`;

  const {t,s} = compute(theta,h);
  tanV.textContent = t.toFixed(3);
  shadowV.textContent = s.toFixed(2);
  insightV.textContent = insight(theta);

  // KPIs slide 2
  if(kTheta) kTheta.textContent = `${theta}°`;
  if(kTan) kTan.textContent = t.toFixed(3);
  if(kShadow) kShadow.textContent = `${s.toFixed(2)}م`;

  // Live sync for AR
  localStorage.setItem("miqat_theta_live", String(theta));

  draw(theta,h);

  if(play) clickSoft(660, 0.05, 0.012);
}

thetaSlider.addEventListener("input", ()=> updateSim(true));
hSlider.addEventListener("input", ()=> updateSim(true));

/* Table capture */
snapBtn.addEventListener("click", ()=>{
  const theta = Number(thetaSlider.value);
  const h = Number(hSlider.value)/100;
  const {t,s} = compute(theta,h);

  if(shotsCount === 0){
    shotsBody.innerHTML = "";
  }

  const tr = document.createElement("tr");
  tr.innerHTML = `<td>${theta}°</td><td>${t.toFixed(3)}</td><td>${h.toFixed(2)}</td><td>${s.toFixed(2)}</td>`;
  shotsBody.appendChild(tr);
  shotsCount++;
  clickSoft(880, 0.08, 0.03);
});

clearTableBtn.addEventListener("click", ()=>{
  shotsBody.innerHTML = `<tr><td colspan="4" class="mutedCell">اضغط “التقاط” لإضافة صف</td></tr>`;
  shotsCount = 0;
  clickSoft(520, 0.08, 0.03);
});

resetBtn.addEventListener("click", ()=>{
  thetaSlider.value = 45;
  hSlider.value = 180;
  updateSim(true);
  clickSoft(740, 0.08, 0.03);
});

/* PNG */
shotBtn.addEventListener("click", ()=>{
  try{
    const theta = Number(thetaSlider.value);
    const h = Number(hSlider.value)/100;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `miqat_sim_theta-${theta}_h-${h.toFixed(2)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    clickSoft(980, 0.08, 0.03);
  }catch(_){}
});

/* Home demo (simulation auto) */
$("#demoThetaBtn").addEventListener("click", ()=>{
  simAuto = !simAuto;
  $("#demoThetaBtn").textContent = simAuto ? "إيقاف عرض اليوم" : "عرض يوم كامل (داخل المحاكاة)";
  clickSoft(900, 0.08, 0.03);

  if(simAuto){
    if(simAutoTimer) clearInterval(simAutoTimer);
    let t = 5;
    simAutoTimer = setInterval(()=>{
      if(!simAuto) return;
      t += 0.7;
      if(t > 80) t = 5;
      thetaSlider.value = String(Math.round(t));
      updateSim(false);
    }, 80);
  }else{
    if(simAutoTimer) clearInterval(simAutoTimer);
    simAutoTimer = null;
  }
});

/* Init */
updateSim(false);

// Init mindmap image labels
initMindmapImage();
