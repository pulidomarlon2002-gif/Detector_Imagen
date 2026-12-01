const MODEL_URL = "https://teachablemachine.withgoogle.com/models/U0hFhClwP/";

// Paleta de colores distintos para cada clase
const BAR_PALETTE = [
  { gradient: "linear-gradient(90deg, #06b6d4, #3b82f6)", solid: "#38bdf8" }, // Cian - Azul
  { gradient: "linear-gradient(90deg, #10b981, #84cc16)", solid: "#34d399" }, // Esmeralda - Lima
  { gradient: "linear-gradient(90deg, #f59e0b, #f97316)", solid: "#fbbf24" }, // Ámbar - Naranja
  { gradient: "linear-gradient(90deg, #ec4899, #8b5cf6)", solid: "#f472b6" }, // Rosa - Violeta
  { gradient: "linear-gradient(90deg, #ef4444, #f43f5e)", solid: "#fb7185" }, // Rojo - Coral
  { gradient: "linear-gradient(90deg, #14b8a6, #6366f1)", solid: "#2dd4bf" }  // Turquesa - Índigo
];

let model = null;
let webcam = null;
let maxPredictions = 0;
let animationId = null;
let isRunning = false;
let rowElements = [];

const statusEl = document.getElementById("status");
const btnStart = document.getElementById("btn-start");
const btnStop = document.getElementById("btn-stop");
const webcamContainer = document.getElementById("webcam-container");
const labelContainer = document.getElementById("label-container");

btnStart.addEventListener("click", init);
btnStop.addEventListener("click", stopWebcam);

async function init() {
  btnStart.disabled = true;
  statusEl.textContent = "Cargando modelo...";

  try {
    const baseUrl = MODEL_URL.endsWith("/") ? MODEL_URL : MODEL_URL + "/";
    const modelURL = baseUrl + "model.json";
    const metadataURL = baseUrl + "metadata.json";

    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    statusEl.textContent = "Iniciando cámara...";
    const flip = true;
    webcam = new tmImage.Webcam(320, 320, flip);
    await webcam.setup();
    await webcam.play();

    webcamContainer.innerHTML = "";
    webcamContainer.appendChild(webcam.canvas);

    buildPredictionRows();

    isRunning = true;
    btnStop.disabled = false;
    statusEl.textContent = "Detectando en tiempo real";

    animationId = window.requestAnimationFrame(loop);
  } catch (error) {
    console.error(error);
    statusEl.textContent = "Error al iniciar la cámara o el modelo (revisa F12)";
    btnStart.disabled = false;
  }
}

function buildPredictionRows() {
  labelContainer.innerHTML = "";
  rowElements = [];

  for (let i = 0; i < maxPredictions; i++) {
    const palette = BAR_PALETTE[i % BAR_PALETTE.length];

    const row = document.createElement("div");
    row.className = "prediction-row";

    const header = document.createElement("div");
    header.className = "prediction-header";

    const badge = document.createElement("span");
    badge.className = "class-badge";

    const dot = document.createElement("span");
    dot.className = "class-dot";
    dot.style.backgroundColor = palette.solid;
    dot.style.boxShadow = `0 0 8px ${palette.solid}`;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = "Clase";

    badge.appendChild(dot);
    badge.appendChild(nameSpan);

    const valueSpan = document.createElement("span");
    valueSpan.className = "class-value";
    valueSpan.textContent = "0.0%";

    header.appendChild(badge);
    header.appendChild(valueSpan);

    const track = document.createElement("div");
    track.className = "progress-track";

    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.background = palette.gradient;

    track.appendChild(fill);
    row.appendChild(header);
    row.appendChild(track);
    labelContainer.appendChild(row);

    rowElements.push({ row, nameSpan, valueSpan, fill });
  }
}

async function loop() {
  if (!isRunning) return;
  webcam.update();
  await predict();
  animationId = window.requestAnimationFrame(loop);
}

async function predict() {
  if (!model || !webcam) return;
  const prediction = await model.predict(webcam.canvas);

  let topIndex = 0;
  let topProb = -1;
  for (let i = 0; i < maxPredictions; i++) {
    if (prediction[i].probability > topProb) {
      topProb = prediction[i].probability;
      topIndex = i;
    }
  }

  for (let i = 0; i < maxPredictions; i++) {
    const className = prediction[i].className;
    const pct = (prediction[i].probability * 100).toFixed(1);
    const item = rowElements[i];

    if (item) {
      item.nameSpan.textContent = className;
      item.valueSpan.textContent = `${pct}%`;
      item.fill.style.width = `${Math.min(100, Math.max(0, Number(pct)))}%`;
      item.row.classList.toggle("is-top", i === topIndex && topProb > 0.5);
    }
  }
}

async function stopWebcam() {
  isRunning = false;
  if (animationId) {
    window.cancelAnimationFrame(animationId);
    animationId = null;
  }
  if (webcam) {
    await webcam.stop();
  }
  btnStart.disabled = false;
  btnStop.disabled = true;
  statusEl.textContent = "Cámara detenida";
}