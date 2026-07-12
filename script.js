(function () {
  "use strict";

  const video = document.getElementById("cameraVideo");
  const cameraCanvas = document.getElementById("cameraCanvas");
  const verticalTimelineCanvas = document.getElementById("verticalTimelineCanvas");
  const horizontalTimelineCanvas = document.getElementById("horizontalTimelineCanvas");
  const workCanvas = document.getElementById("workCanvas");
  const lineResizeCanvas = document.getElementById("lineResizeCanvas");

  const cameraCtx = cameraCanvas.getContext("2d", { willReadFrequently: false });
  const verticalCtx = verticalTimelineCanvas.getContext("2d");
  const horizontalCtx = horizontalTimelineCanvas.getContext("2d");
  const workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
  const lineResizeCtx = lineResizeCanvas.getContext("2d", { willReadFrequently: false });

  const startCameraButton = document.getElementById("startCameraButton");
  const stopCameraButton = document.getElementById("stopCameraButton");
  const startCaptureButton = document.getElementById("startCaptureButton");
  const pauseCaptureButton = document.getElementById("pauseCaptureButton");
  const clearButton = document.getElementById("clearButton");
  const saveButton = document.getElementById("saveButton");
  const cameraSelect = document.getElementById("cameraSelect");
  const normalModeButton = document.getElementById("normalModeButton");
  const diffModeButton = document.getElementById("diffModeButton");
  const verticalDiffSaveThresholdSlider = document.getElementById("verticalDiffSaveThresholdSlider");
  const verticalDiffSaveThresholdValue = document.getElementById("verticalDiffSaveThresholdValue");
  const horizontalDiffSaveThresholdSlider = document.getElementById("horizontalDiffSaveThresholdSlider");
  const horizontalDiffSaveThresholdValue = document.getElementById("horizontalDiffSaveThresholdValue");
  const lineSpeedSlider = document.getElementById("lineSpeedSlider");
  const lineSpeedValue = document.getElementById("lineSpeedValue");
  const fixedVerticalLineModeButton = document.getElementById("fixedVerticalLineModeButton");
  const randomVerticalLineModeButton = document.getElementById("randomVerticalLineModeButton");
  const fixedHorizontalLineModeButton = document.getElementById("fixedHorizontalLineModeButton");
  const randomHorizontalLineModeButton = document.getElementById("randomHorizontalLineModeButton");
  const statusText = document.getElementById("statusText");
  const cameraInfo = document.getElementById("cameraInfo");

  let mediaStream = null;
  let animationId = null;
  let isCapturing = false;
  let captureMode = "normal";
  let previousVerticalLine = null;
  let previousHorizontalLine = null;
  let selectedCameraDeviceId = "";
  let lastCaptureTime = 0;
  const captureIntervalMs = 1000 / 60;
  const diffThreshold = 10;
  let verticalDiffSaveThresholdPercent = Number(verticalDiffSaveThresholdSlider.value);
  let horizontalDiffSaveThresholdPercent = Number(horizontalDiffSaveThresholdSlider.value);
  let lineSpeedPxPerSecond = Number(lineSpeedSlider.value);
  let verticalLinePositionMode = "fixed";
  let horizontalLinePositionMode = "fixed";
  const verticalLineState = { position: null, velocity: 0 };
  const horizontalLineState = { position: null, velocity: 0 };
  let lastWanderTimestamp = 0;
  const timelineBackgroundColor = "#05080d";
  const settingsStorageKey = "cameraLineTimelineViewer.settings";

  loadSavedSettings();
  clearAllCanvases();
  drawEmptyPreview();

  startCameraButton.addEventListener("click", startCamera);
  stopCameraButton.addEventListener("click", stopCamera);
  cameraSelect.addEventListener("change", changeCamera);
  startCaptureButton.addEventListener("click", startCapture);
  pauseCaptureButton.addEventListener("click", pauseCapture);
  clearButton.addEventListener("click", clearTimelines);
  saveButton.addEventListener("click", saveCombinedImage);
  normalModeButton.addEventListener("click", () => setCaptureMode("normal"));
  diffModeButton.addEventListener("click", () => setCaptureMode("diff"));
  verticalDiffSaveThresholdSlider.addEventListener("input", updateVerticalDiffSaveThreshold);
  horizontalDiffSaveThresholdSlider.addEventListener("input", updateHorizontalDiffSaveThreshold);
  lineSpeedSlider.addEventListener("input", updateLineSpeed);
  fixedVerticalLineModeButton.addEventListener("click", () => setVerticalLinePositionMode("fixed"));
  randomVerticalLineModeButton.addEventListener("click", () => setVerticalLinePositionMode("random"));
  fixedHorizontalLineModeButton.addEventListener("click", () => setHorizontalLinePositionMode("fixed"));
  randomHorizontalLineModeButton.addEventListener("click", () => setHorizontalLinePositionMode("random"));

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus("getUserMedia is not available in this browser.", true);
      return;
    }

    try {
      setStatus("Requesting camera access...");
      mediaStream = await requestCameraStream(selectedCameraDeviceId, true);

      video.srcObject = mediaStream;
      await video.play();
      syncWorkCanvasSize();
      updateSelectedCameraFromStream();
      await refreshCameraDevices();

      startCameraButton.disabled = true;
      stopCameraButton.disabled = false;
      startCaptureButton.disabled = false;
      document.body.classList.add("is-camera-on");
      setStatus("Camera running");
      updateCameraInfo();

      if (animationId === null) {
        animationId = requestAnimationFrame(renderLoop);
      }
    } catch (error) {
      setStatus(`Camera error: ${error.message}`, true);
    }
  }

  async function changeCamera() {
    selectedCameraDeviceId = cameraSelect.value;
    saveSettings();

    if (!mediaStream) {
      return;
    }

    const shouldResumeCapture = isCapturing;
    pauseCapture();

    try {
      setStatus("Switching camera...");
      stopMediaTracks();
      mediaStream = await requestCameraStream(selectedCameraDeviceId, true);
      video.srcObject = mediaStream;
      await video.play();
      syncWorkCanvasSize();
      updateSelectedCameraFromStream();
      await refreshCameraDevices();
      resetPreviousLines();
      resetWanderingLines();

      startCameraButton.disabled = true;
      stopCameraButton.disabled = false;
      startCaptureButton.disabled = false;
      document.body.classList.add("is-camera-on");
      setStatus("Camera switched");

      if (shouldResumeCapture) {
        startCapture();
      }
    } catch (error) {
      setStatus(`Camera switch error: ${error.message}`, true);
      mediaStream = null;
      video.srcObject = null;
      document.body.classList.remove("is-camera-on");
      startCameraButton.disabled = false;
      stopCameraButton.disabled = true;
      startCaptureButton.disabled = true;
      pauseCaptureButton.disabled = true;
      cameraInfo.textContent = "No stream";
      drawEmptyPreview();
    }
  }

  function getCameraConstraints(deviceId) {
    const videoConstraints = {
      width: { ideal: 1280 },
      height: { ideal: 720 }
    };

    if (deviceId) {
      videoConstraints.deviceId = { exact: deviceId };
    } else {
      videoConstraints.facingMode = "environment";
    }

    return {
      video: videoConstraints,
      audio: false
    };
  }

  async function requestCameraStream(deviceId, allowFallback) {
    try {
      return await navigator.mediaDevices.getUserMedia(getCameraConstraints(deviceId));
    } catch (error) {
      if (!allowFallback || !deviceId) {
        throw error;
      }

      selectedCameraDeviceId = "";
      cameraSelect.value = "";
      saveSettings();
      return navigator.mediaDevices.getUserMedia(getCameraConstraints(""));
    }
  }

  async function refreshCameraDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      cameraSelect.disabled = true;
      return;
    }

    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((device) => device.kind === "videoinput");
    const previousValue = selectedCameraDeviceId;

    cameraSelect.textContent = "";
    cameraSelect.appendChild(createCameraOption("", "Default camera"));

    cameras.forEach((camera, index) => {
      cameraSelect.appendChild(createCameraOption(camera.deviceId, camera.label || `Camera ${index + 1}`));
    });

    const hasPreviousValue = cameras.some((camera) => camera.deviceId === previousValue);
    cameraSelect.value = hasPreviousValue ? previousValue : "";
    selectedCameraDeviceId = cameraSelect.value;
    cameraSelect.disabled = cameras.length === 0;
    saveSettings();
  }

  function createCameraOption(value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  }

  function updateSelectedCameraFromStream() {
    if (!mediaStream) {
      return;
    }

    const videoTrack = mediaStream.getVideoTracks()[0];
    const settings = videoTrack ? videoTrack.getSettings() : {};

    if (settings.deviceId) {
      selectedCameraDeviceId = settings.deviceId;
      cameraSelect.value = selectedCameraDeviceId;
      saveSettings();
    }
  }

  function stopCamera() {
    pauseCapture();

    stopMediaTracks();
    mediaStream = null;

    video.srcObject = null;
    resetPreviousLines();
    resetWanderingLines();
    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    document.body.classList.remove("is-camera-on");
    startCameraButton.disabled = false;
    stopCameraButton.disabled = true;
    startCaptureButton.disabled = true;
    pauseCaptureButton.disabled = true;
    cameraSelect.disabled = true;
    cameraInfo.textContent = "No stream";
    setStatus("Camera stopped");
    drawEmptyPreview();
  }

  function stopMediaTracks() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
  }

  function startCapture() {
    if (!mediaStream || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      setStatus("Start the camera before capturing.", true);
      return;
    }

    isCapturing = true;
    lastCaptureTime = 0;
    document.body.classList.add("is-capturing");
    startCaptureButton.disabled = true;
    pauseCaptureButton.disabled = false;
    setStatus("Capturing center lines");
  }

  function pauseCapture() {
    isCapturing = false;
    document.body.classList.remove("is-capturing");

    if (mediaStream) {
      startCaptureButton.disabled = false;
      pauseCaptureButton.disabled = true;
      setStatus("Capture paused");
    }
  }

  function renderLoop(timestamp) {
    if (mediaStream && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (workCanvas.width !== video.videoWidth || workCanvas.height !== video.videoHeight) {
        syncWorkCanvasSize();
      }

      updateWanderingLines(timestamp, workCanvas.width, workCanvas.height);
      drawCameraPreview();
      drawMirrored(workCtx, video, workCanvas.width, 0, 0, workCanvas.width, workCanvas.height);

      if (isCapturing && timestamp - lastCaptureTime >= captureIntervalMs) {
        captureCenterLines();
        lastCaptureTime = timestamp;
      }
    }

    animationId = requestAnimationFrame(renderLoop);
  }

  function updateWanderingLines(timestamp, maxX, maxY) {
    const verticalIsRandom = verticalLinePositionMode === "random";
    const horizontalIsRandom = horizontalLinePositionMode === "random";

    if (!verticalIsRandom) {
      verticalLineState.position = maxX / 2;
      verticalLineState.velocity = 0;
    }
    if (!horizontalIsRandom) {
      horizontalLineState.position = maxY / 2;
      horizontalLineState.velocity = 0;
    }

    if (!verticalIsRandom && !horizontalIsRandom) {
      lastWanderTimestamp = 0;
      return;
    }

    if (verticalIsRandom && verticalLineState.position === null) {
      verticalLineState.position = maxX / 2;
    }
    if (horizontalIsRandom && horizontalLineState.position === null) {
      horizontalLineState.position = maxY / 2;
    }

    if (lastWanderTimestamp === 0) {
      lastWanderTimestamp = timestamp;
      return;
    }

    const dt = Math.min((timestamp - lastWanderTimestamp) / 1000, 0.2);
    lastWanderTimestamp = timestamp;

    if (verticalIsRandom) {
      stepWanderAxis(verticalLineState, dt, lineSpeedPxPerSecond, maxX);
    }
    if (horizontalIsRandom) {
      stepWanderAxis(horizontalLineState, dt, lineSpeedPxPerSecond, maxY);
    }
  }

  function stepWanderAxis(state, dt, maxSpeed, bound) {
    if (maxSpeed <= 0 || dt <= 0) {
      state.velocity = 0;
      return;
    }

    const acceleration = maxSpeed * 1.5;
    state.velocity += (Math.random() - 0.5) * 2 * acceleration * dt;
    state.velocity = Math.max(-maxSpeed, Math.min(maxSpeed, state.velocity));
    state.position += state.velocity * dt;

    if (state.position < 0) {
      state.position = 0;
      state.velocity = Math.abs(state.velocity);
    } else if (state.position > bound) {
      state.position = bound;
      state.velocity = -Math.abs(state.velocity);
    }
  }

  function resetWanderingLines() {
    resetVerticalLineState();
    resetHorizontalLineState();
    lastWanderTimestamp = 0;
  }

  function resetVerticalLineState() {
    verticalLineState.position = null;
    verticalLineState.velocity = 0;
    lastWanderTimestamp = 0;
  }

  function resetHorizontalLineState() {
    horizontalLineState.position = null;
    horizontalLineState.velocity = 0;
    lastWanderTimestamp = 0;
  }

  function syncWorkCanvasSize() {
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 360;
    workCanvas.width = width;
    workCanvas.height = height;
    updateCameraInfo();
  }

  function drawCameraPreview() {
    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;

    cameraCtx.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    drawContain(cameraCtx, video, sourceWidth, sourceHeight, cameraCanvas.width, cameraCanvas.height);

    const projection = getContainProjection(sourceWidth, sourceHeight, cameraCanvas.width, cameraCanvas.height);
    const guideX = projection.dx + (verticalLineState.position ?? sourceWidth / 2) * projection.scale;
    const guideY = projection.dy + (horizontalLineState.position ?? sourceHeight / 2) * projection.scale;
    drawGuides(cameraCtx, cameraCanvas.width, cameraCanvas.height, guideX, guideY);
  }

  function getContainProjection(sourceWidth, sourceHeight, targetWidth, targetHeight) {
    if (!sourceWidth || !sourceHeight) {
      return { scale: 1, dx: 0, dy: 0 };
    }

    const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
    return {
      scale,
      dx: (targetWidth - sourceWidth * scale) / 2,
      dy: (targetHeight - sourceHeight * scale) / 2
    };
  }

  function drawGuides(ctx, width, height, guideX, guideY) {
    const x = Math.floor(guideX ?? width / 2) + 0.5;
    const y = Math.floor(guideY ?? height / 2) + 0.5;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(20, 100, 165, 0.95)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    ctx.restore();
  }

  function captureCenterLines() {
    const videoWidth = workCanvas.width;
    const videoHeight = workCanvas.height;
    if (!videoWidth || !videoHeight) {
      return;
    }

    const lineX = Math.min(videoWidth - 1, Math.max(0, Math.floor(verticalLineState.position ?? videoWidth / 2)));
    const lineY = Math.min(videoHeight - 1, Math.max(0, Math.floor(horizontalLineState.position ?? videoHeight / 2)));
    const verticalLine = workCtx.getImageData(lineX, 0, 1, videoHeight);
    const horizontalLine = workCtx.getImageData(0, lineY, videoWidth, 1);
    const shouldSaveVerticalLine = shouldSaveLine(verticalLine, previousVerticalLine, verticalDiffSaveThresholdPercent);
    const shouldSaveHorizontalLine = shouldSaveLine(horizontalLine, previousHorizontalLine, horizontalDiffSaveThresholdPercent);

    previousVerticalLine = cloneImageData(verticalLine);
    previousHorizontalLine = cloneImageData(horizontalLine);

    if (shouldSaveVerticalLine) {
      appendVerticalLine(verticalLine, videoHeight);
    }

    if (shouldSaveHorizontalLine) {
      appendHorizontalLine(horizontalLine, videoWidth);
    }
  }

  function shouldSaveLine(currentLine, previousLine, saveThresholdPercent) {
    if (captureMode !== "diff") {
      return true;
    }

    if (!previousLine || previousLine.width !== currentLine.width || previousLine.height !== currentLine.height) {
      return false;
    }

    return hasEnoughDifference(currentLine, previousLine, saveThresholdPercent);
  }

  function hasEnoughDifference(currentLine, previousLine, saveThresholdPercent) {
    const current = currentLine.data;
    const previous = previousLine.data;
    let changedPixels = 0;
    const pixelCount = current.length / 4;
    const minimumChangedPixels = getMinimumChangedPixels(pixelCount, saveThresholdPercent);

    for (let index = 0; index < current.length; index += 4) {
      const redDiff = Math.abs(current[index] - previous[index]);
      const greenDiff = Math.abs(current[index + 1] - previous[index + 1]);
      const blueDiff = Math.abs(current[index + 2] - previous[index + 2]);
      const maxDiff = Math.max(redDiff, greenDiff, blueDiff);

      if (maxDiff > diffThreshold) {
        changedPixels += 1;
        if (changedPixels >= minimumChangedPixels) {
          return true;
        }
      }
    }

    return false;
  }

  function getMinimumChangedPixels(pixelCount, saveThresholdPercent) {
    if (saveThresholdPercent <= 0) {
      return 1;
    }

    return Math.max(1, Math.ceil(pixelCount * (saveThresholdPercent / 100)));
  }

  function cloneImageData(sourceLine) {
    return new ImageData(new Uint8ClampedArray(sourceLine.data), sourceLine.width, sourceLine.height);
  }

  function appendVerticalLine(imageData, sourceHeight) {
    const width = verticalTimelineCanvas.width;
    const height = verticalTimelineCanvas.height;

    verticalCtx.drawImage(verticalTimelineCanvas, 1, 0, width - 1, height, 0, 0, width - 1, height);
    verticalCtx.clearRect(width - 1, 0, 1, height);

    lineResizeCanvas.width = 1;
    lineResizeCanvas.height = sourceHeight;
    lineResizeCtx.putImageData(imageData, 0, 0);
    verticalCtx.imageSmoothingEnabled = false;
    verticalCtx.drawImage(lineResizeCanvas, 0, 0, 1, sourceHeight, width - 1, 0, 1, height);
  }

  function appendHorizontalLine(imageData, sourceWidth) {
    const width = horizontalTimelineCanvas.width;
    const height = horizontalTimelineCanvas.height;

    horizontalCtx.drawImage(horizontalTimelineCanvas, 0, 1, width, height - 1, 0, 0, width, height - 1);
    horizontalCtx.clearRect(0, height - 1, width, 1);

    lineResizeCanvas.width = sourceWidth;
    lineResizeCanvas.height = 1;
    lineResizeCtx.putImageData(imageData, 0, 0);
    horizontalCtx.imageSmoothingEnabled = false;
    horizontalCtx.drawImage(lineResizeCanvas, 0, 0, sourceWidth, 1, 0, height - 1, width, 1);
  }

  function clearTimelines() {
    verticalCtx.clearRect(0, 0, verticalTimelineCanvas.width, verticalTimelineCanvas.height);
    horizontalCtx.clearRect(0, 0, horizontalTimelineCanvas.width, horizontalTimelineCanvas.height);
    fillTimelineBackgrounds();
    resetPreviousLines();
    setStatus(mediaStream ? "Timelines cleared" : "Camera stopped");
  }

  function clearAllCanvases() {
    cameraCtx.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    clearTimelines();
  }

  function fillTimelineBackgrounds() {
    fillCanvas(verticalCtx, verticalTimelineCanvas, timelineBackgroundColor);
    fillCanvas(horizontalCtx, horizontalTimelineCanvas, timelineBackgroundColor);
  }

  function drawEmptyPreview() {
    fillCanvas(cameraCtx, cameraCanvas, "#05080d");
    cameraCtx.save();
    cameraCtx.fillStyle = "#94a3b8";
    cameraCtx.font = "16px Arial, Helvetica, sans-serif";
    cameraCtx.textAlign = "center";
    cameraCtx.textBaseline = "middle";
    cameraCtx.fillText("Start Camera", cameraCanvas.width / 2, cameraCanvas.height / 2);
    drawGuides(cameraCtx, cameraCanvas.width, cameraCanvas.height, cameraCanvas.width / 2, cameraCanvas.height / 2);
    cameraCtx.restore();
  }

  function fillCanvas(ctx, canvas, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function saveCombinedImage() {
    const padding = 24;
    const headerHeight = 34;
    const gap = 20;
    const outputWidth = 900;
    const cameraHeight = Math.round((cameraCanvas.height / cameraCanvas.width) * outputWidth);
    const timelineHeight = Math.round((verticalTimelineCanvas.height / verticalTimelineCanvas.width) * outputWidth);
    const outputHeight = padding * 2 + (headerHeight * 3) + cameraHeight + timelineHeight * 2 + gap * 2;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = outputWidth + padding * 2;
    exportCanvas.height = outputHeight;
    const exportCtx = exportCanvas.getContext("2d");

    exportCtx.fillStyle = "#ffffff";
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    let y = padding;
    const settingsLabel = getSettingsLabel();
    y = drawExportSection(exportCtx, `Camera Preview (${settingsLabel})`, cameraCanvas, padding, y, outputWidth, cameraHeight, headerHeight);
    y += gap;
    y = drawExportSection(exportCtx, `Vertical Line Timeline (${settingsLabel})`, verticalTimelineCanvas, padding, y, outputWidth, timelineHeight, headerHeight);
    y += gap;
    drawExportSection(exportCtx, `Horizontal Line Timeline (${settingsLabel})`, horizontalTimelineCanvas, padding, y, outputWidth, timelineHeight, headerHeight);

    const link = document.createElement("a");
    link.href = exportCanvas.toDataURL("image/png");
    link.download = `line_timeline_${getFilenameSettingsLabel()}_${formatTimestamp(new Date())}.png`;
    link.click();
  }

  function drawExportSection(ctx, title, sourceCanvas, x, y, width, height, headerHeight) {
    ctx.fillStyle = "#17202c";
    ctx.font = "bold 18px Arial, Helvetica, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(title, x, y);

    const imageY = y + headerHeight;
    ctx.drawImage(sourceCanvas, x, imageY, width, height);
    ctx.strokeStyle = "#d7dde5";
    ctx.strokeRect(x, imageY, width, height);
    return imageY + height;
  }

  function drawContain(ctx, source, sourceWidth, sourceHeight, targetWidth, targetHeight) {
    fillCanvas(ctx, cameraCanvas, "#05080d");

    if (!sourceWidth || !sourceHeight) {
      return;
    }

    const projection = getContainProjection(sourceWidth, sourceHeight, targetWidth, targetHeight);
    drawMirrored(ctx, source, targetWidth, projection.dx, projection.dy, sourceWidth * projection.scale, sourceHeight * projection.scale);
  }

  function drawMirrored(ctx, source, targetWidth, dx, dy, drawWidth, drawHeight) {
    ctx.save();
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, dx, dy, drawWidth, drawHeight);
    ctx.restore();
  }

  function formatTimestamp(date) {
    const parts = [
      date.getFullYear(),
      pad2(date.getMonth() + 1),
      pad2(date.getDate()),
      "_",
      pad2(date.getHours()),
      pad2(date.getMinutes()),
      pad2(date.getSeconds())
    ];
    return parts.join("");
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function updateCameraInfo() {
    if (!mediaStream) {
      cameraInfo.textContent = "No stream";
      return;
    }

    const width = video.videoWidth || workCanvas.width;
    const height = video.videoHeight || workCanvas.height;
    cameraInfo.textContent = width && height ? `${width} x ${height}` : "Starting stream";
  }

  function setCaptureMode(mode, persist) {
    captureMode = mode;
    resetPreviousLines();
    normalModeButton.classList.toggle("is-active", mode === "normal");
    diffModeButton.classList.toggle("is-active", mode === "diff");
    normalModeButton.setAttribute("aria-pressed", String(mode === "normal"));
    diffModeButton.setAttribute("aria-pressed", String(mode === "diff"));

    if (persist !== false) {
      saveSettings();
    }

    if (mediaStream) {
      setStatus(mode === "diff" ? "Difference capture mode" : "Normal capture mode");
    }
  }

  function updateVerticalDiffSaveThreshold() {
    verticalDiffSaveThresholdPercent = Number(verticalDiffSaveThresholdSlider.value);
    verticalDiffSaveThresholdValue.textContent = `${verticalDiffSaveThresholdPercent}%`;
    resetPreviousLines();
    saveSettings();

    if (mediaStream && captureMode === "diff") {
      setStatus(`Difference capture mode, V ${verticalDiffSaveThresholdPercent}%, H ${horizontalDiffSaveThresholdPercent}%`);
    }
  }

  function updateHorizontalDiffSaveThreshold() {
    horizontalDiffSaveThresholdPercent = Number(horizontalDiffSaveThresholdSlider.value);
    horizontalDiffSaveThresholdValue.textContent = `${horizontalDiffSaveThresholdPercent}%`;
    resetPreviousLines();
    saveSettings();

    if (mediaStream && captureMode === "diff") {
      setStatus(`Difference capture mode, V ${verticalDiffSaveThresholdPercent}%, H ${horizontalDiffSaveThresholdPercent}%`);
    }
  }

  function updateLineSpeed() {
    lineSpeedPxPerSecond = Number(lineSpeedSlider.value);
    lineSpeedValue.textContent = `${lineSpeedPxPerSecond} px/s`;
    saveSettings();
  }

  function setVerticalLinePositionMode(mode, persist) {
    verticalLinePositionMode = mode;
    fixedVerticalLineModeButton.classList.toggle("is-active", mode === "fixed");
    randomVerticalLineModeButton.classList.toggle("is-active", mode === "random");
    fixedVerticalLineModeButton.setAttribute("aria-pressed", String(mode === "fixed"));
    randomVerticalLineModeButton.setAttribute("aria-pressed", String(mode === "random"));
    resetVerticalLineState();
    updateLineSpeedSliderEnabled();

    if (persist !== false) {
      saveSettings();
    }

    if (mediaStream) {
      setStatus(mode === "random" ? "Vertical line moving randomly" : "Vertical line fixed at center");
    }
  }

  function setHorizontalLinePositionMode(mode, persist) {
    horizontalLinePositionMode = mode;
    fixedHorizontalLineModeButton.classList.toggle("is-active", mode === "fixed");
    randomHorizontalLineModeButton.classList.toggle("is-active", mode === "random");
    fixedHorizontalLineModeButton.setAttribute("aria-pressed", String(mode === "fixed"));
    randomHorizontalLineModeButton.setAttribute("aria-pressed", String(mode === "random"));
    resetHorizontalLineState();
    updateLineSpeedSliderEnabled();

    if (persist !== false) {
      saveSettings();
    }

    if (mediaStream) {
      setStatus(mode === "random" ? "Horizontal line moving randomly" : "Horizontal line fixed at center");
    }
  }

  function updateLineSpeedSliderEnabled() {
    lineSpeedSlider.disabled = verticalLinePositionMode !== "random" && horizontalLinePositionMode !== "random";
  }

  function loadSavedSettings() {
    try {
      const savedSettings = JSON.parse(localStorage.getItem(settingsStorageKey) || "{}");
      const savedVerticalThreshold = Number(
        savedSettings.verticalDiffSaveThresholdPercent ?? savedSettings.diffSaveThresholdPercent
      );
      const savedHorizontalThreshold = Number(
        savedSettings.horizontalDiffSaveThresholdPercent ?? savedSettings.diffSaveThresholdPercent
      );
      const min = Number(verticalDiffSaveThresholdSlider.min);
      const max = Number(verticalDiffSaveThresholdSlider.max);

      if (Number.isFinite(savedVerticalThreshold)) {
        verticalDiffSaveThresholdPercent = Math.min(max, Math.max(min, Math.round(savedVerticalThreshold)));
        verticalDiffSaveThresholdSlider.value = String(verticalDiffSaveThresholdPercent);
      }

      if (Number.isFinite(savedHorizontalThreshold)) {
        horizontalDiffSaveThresholdPercent = Math.min(max, Math.max(min, Math.round(savedHorizontalThreshold)));
        horizontalDiffSaveThresholdSlider.value = String(horizontalDiffSaveThresholdPercent);
      }

      verticalDiffSaveThresholdValue.textContent = `${verticalDiffSaveThresholdPercent}%`;
      horizontalDiffSaveThresholdValue.textContent = `${horizontalDiffSaveThresholdPercent}%`;

      if (savedSettings.captureMode === "diff" || savedSettings.captureMode === "normal") {
        setCaptureMode(savedSettings.captureMode, false);
      }

      if (typeof savedSettings.selectedCameraDeviceId === "string") {
        selectedCameraDeviceId = savedSettings.selectedCameraDeviceId;
      }

      const savedLineSpeed = Number(savedSettings.lineSpeedPxPerSecond);
      const speedMin = Number(lineSpeedSlider.min);
      const speedMax = Number(lineSpeedSlider.max);
      if (Number.isFinite(savedLineSpeed)) {
        lineSpeedPxPerSecond = Math.min(speedMax, Math.max(speedMin, Math.round(savedLineSpeed)));
        lineSpeedSlider.value = String(lineSpeedPxPerSecond);
      }
      lineSpeedValue.textContent = `${lineSpeedPxPerSecond} px/s`;

      if (savedSettings.verticalLinePositionMode === "fixed" || savedSettings.verticalLinePositionMode === "random") {
        setVerticalLinePositionMode(savedSettings.verticalLinePositionMode, false);
      }

      if (savedSettings.horizontalLinePositionMode === "fixed" || savedSettings.horizontalLinePositionMode === "random") {
        setHorizontalLinePositionMode(savedSettings.horizontalLinePositionMode, false);
      }
    } catch (error) {
      verticalDiffSaveThresholdValue.textContent = `${verticalDiffSaveThresholdPercent}%`;
      horizontalDiffSaveThresholdValue.textContent = `${horizontalDiffSaveThresholdPercent}%`;
      lineSpeedValue.textContent = `${lineSpeedPxPerSecond} px/s`;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(settingsStorageKey, JSON.stringify({
        captureMode,
        verticalDiffSaveThresholdPercent,
        horizontalDiffSaveThresholdPercent,
        selectedCameraDeviceId,
        lineSpeedPxPerSecond,
        verticalLinePositionMode,
        horizontalLinePositionMode
      }));
    } catch (error) {
      // Ignore storage errors so capture remains usable in restricted browser modes.
    }
  }

  function getSettingsLabel() {
    if (captureMode === "diff") {
      return `Diff, V ${verticalDiffSaveThresholdPercent}%, H ${horizontalDiffSaveThresholdPercent}%`;
    }

    return "Normal";
  }

  function getFilenameSettingsLabel() {
    if (captureMode === "diff") {
      return `diff_v${verticalDiffSaveThresholdPercent}pct_h${horizontalDiffSaveThresholdPercent}pct`;
    }

    return "normal";
  }

  function resetPreviousLines() {
    previousVerticalLine = null;
    previousHorizontalLine = null;
  }

  function setStatus(message, isError) {
    statusText.textContent = message;
    statusText.classList.toggle("is-error", Boolean(isError));
  }

  // --- Presentation layer (view switch, settings drawer, camera PiP) ------

  const settingsButton = document.getElementById("settingsButton");
  const settingsDrawer = document.getElementById("settingsDrawer");
  const drawerCloseButton = document.getElementById("drawerCloseButton");
  const viewBothButton = document.getElementById("viewBothButton");
  const viewVerticalButton = document.getElementById("viewVerticalButton");
  const viewHorizontalButton = document.getElementById("viewHorizontalButton");
  const pipToggleButton = document.getElementById("pipToggleButton");
  const cameraPip = document.getElementById("cameraPip");
  const viewModeStorageKey = "cameraLineTimelineViewer.viewMode";
  const viewModes = ["both", "vertical", "horizontal"];

  settingsButton.addEventListener("click", () => setDrawerOpen(!settingsDrawer.classList.contains("is-open")));
  drawerCloseButton.addEventListener("click", () => setDrawerOpen(false));
  viewBothButton.addEventListener("click", () => setViewMode("both"));
  viewVerticalButton.addEventListener("click", () => setViewMode("vertical"));
  viewHorizontalButton.addEventListener("click", () => setViewMode("horizontal"));
  pipToggleButton.addEventListener("click", togglePip);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setDrawerOpen(false);
    }
  });

  loadViewMode();

  function setDrawerOpen(open) {
    settingsDrawer.classList.toggle("is-open", open);
    settingsDrawer.setAttribute("aria-hidden", String(!open));
    settingsButton.classList.toggle("is-active", open);
  }

  function setViewMode(mode, persist) {
    viewModes.forEach((name) => document.body.classList.toggle(`view-${name}`, name === mode));
    viewBothButton.classList.toggle("is-active", mode === "both");
    viewVerticalButton.classList.toggle("is-active", mode === "vertical");
    viewHorizontalButton.classList.toggle("is-active", mode === "horizontal");

    if (persist !== false) {
      try {
        localStorage.setItem(viewModeStorageKey, mode);
      } catch (error) {
        // Ignore storage errors.
      }
    }
  }

  function loadViewMode() {
    try {
      const savedMode = localStorage.getItem(viewModeStorageKey);
      if (viewModes.includes(savedMode)) {
        setViewMode(savedMode, false);
      }
    } catch (error) {
      // Ignore storage errors.
    }
  }

  function togglePip() {
    const minimized = cameraPip.classList.toggle("is-min");
    pipToggleButton.textContent = minimized ? "+" : "−";
    pipToggleButton.setAttribute("aria-label", minimized ? "Expand preview" : "Minimize preview");
  }
})();
