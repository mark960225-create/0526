const videoElement = document.getElementById("input_video");
const canvasElement = document.getElementById("output_canvas");
const canvasCtx = canvasElement.getContext("2d");
const statusText = document.getElementById("status_text");
const feedbackText = document.getElementById("feedback_text");
const startButton = document.getElementById("start_button");
const stopButton = document.getElementById("stop_button");

let camera = null;
let lastSpokenLabel = "";
let speakingCooldown = false;

const faceMesh = new FaceMesh({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});
faceMesh.onResults(onResults);

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

function startCamera() {
  statusText.textContent = "狀態：啟動中，請允許存取相機...";
  if (camera) {
    return;
  }

  camera = new Camera(videoElement, {
    onFrame: async () => {
      await faceMesh.send({ image: videoElement });
    },
    width: 1280,
    height: 720,
  });

  camera.start().then(() => {
    statusText.textContent = "狀態：已啟動，相機運行中";
    startButton.disabled = true;
    stopButton.disabled = false;
  }).catch((error) => {
    statusText.textContent = `狀態：相機啟動失敗，請檢查權限。`;
    console.error(error);
  });
}

function stopCamera() {
  if (camera) {
    camera.stop();
    camera = null;
    startButton.disabled = false;
    stopButton.disabled = true;
    statusText.textContent = "狀態：已停止";
    feedbackText.textContent = "已停止偵測。按啟動攝影機重新開始。";
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  }
}

function onResults(results) {
  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
    statusText.textContent = "狀態：未偵測到臉部，請移動臉部到畫面中。";
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    return;
  }

  statusText.textContent = "狀態：已偵測臉部";
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;

  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  for (const landmarks of results.multiFaceLandmarks) {
    drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, { color: "rgba(0, 255, 207, 0.35)", lineWidth: 1 });
    drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, { color: "#FF0000" });
    drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYE, { color: "#00FF00" });
    drawConnectors(canvasCtx, landmarks, FACEMESH_LIPS, { color: "#FFFF00" });
  }

  const expression = classifyExpression(results.multiFaceLandmarks[0]);
  updateFeedback(expression);
  canvasCtx.restore();
}

function classifyExpression(landmarks) {
  const mouthLeft = landmarks[61];
  const mouthRight = landmarks[291];
  const mouthTop = landmarks[13];
  const mouthBottom = landmarks[14];

  const mouthWidth = distance(mouthLeft, mouthRight);
  const mouthHeight = distance(mouthTop, mouthBottom);
  const smileRatio = mouthWidth / Math.max(mouthHeight, 0.0001);
  const openMouthRatio = mouthHeight / Math.max(mouthWidth, 0.0001);

  if (openMouthRatio > 0.35) {
    return "驚訝";
  }

  if (smileRatio > 3.2) {
    return "笑臉";
  }

  return "自然";
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function updateFeedback(label) {
  let message = "目前未辨識到特定表情。";

  if (label === "笑臉") {
    message = "你今天心情看起來不錯喔！";
  } else if (label === "驚訝") {
    message = "哇，看起來你有些驚訝！";
  } else if (label === "好奇") {
    message = "你看起來很專注，繼續保持觀察。";
  } else {
    message = "保持自然就很好。";
  }

  feedbackText.textContent = message;
  speakFeedback(message, label);
}

function speakFeedback(message, label) {
  if (speakingCooldown && lastSpokenLabel === label) {
    return;
  }

  if (window.speechSynthesis.speaking) {
    return;
  }

  lastSpokenLabel = label;
  speakingCooldown = true;

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "zh-TW";
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;
  utterance.onend = () => {
    speakingCooldown = false;
  };
  window.speechSynthesis.speak(utterance);
}
