/**
 * 基于音频节拍的自动分割
 * 原理：检测音乐 BPM，每 8 拍（一个舞蹈短句）生成一个分割点
 */
const AudioAnalyzer = {
  _aborted: false,

  abort() {
    this._aborted = true;
  },

  _checkAbort() {
    if (this._aborted) {
      const err = new Error('ABORTED');
      err.name = 'AbortError';
      throw err;
    }
  },

  async analyze(videoSrc, onProgress) {
    this._aborted = false;
    onProgress('正在加载音频...', 10);
    this._checkAbort();

    const response = await fetch(videoSrc);
    if (!response.ok) throw new Error('无法读取视频文件，请确认使用本地服务器（python3 -m http.server）访问');
    const arrayBuffer = await response.arrayBuffer();
    this._checkAbort();

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    await audioCtx.close();
    this._checkAbort();

    onProgress('正在分析节拍...', 40);

    const sampleRate = audioBuffer.sampleRate;
    const duration = audioBuffer.duration;
    // 取左声道，如果是单声道也没问题
    const rawData = audioBuffer.getChannelData(0);

    // 每 10ms 一帧，计算 RMS 能量
    const hopSamples = Math.floor(sampleRate * 0.01);
    const numFrames = Math.floor(rawData.length / hopSamples);
    const energy = new Float32Array(numFrames);
    for (let i = 0; i < numFrames; i++) {
      let sum = 0;
      const start = i * hopSamples;
      for (let j = 0; j < hopSamples; j++) {
        sum += rawData[start + j] ** 2;
      }
      energy[i] = Math.sqrt(sum / hopSamples);
    }

    this._checkAbort();
    onProgress('正在估算 BPM...', 65);

    // onset strength = 能量正向变化（相当于简化版 spectral flux）
    const onset = new Float32Array(numFrames);
    for (let i = 1; i < numFrames; i++) {
      onset[i] = Math.max(0, energy[i] - energy[i - 1]);
    }

    const fps = 1 / 0.01; // 100 frames/sec
    const bpm = this._estimateBPM(onset, fps);
    const beatDuration = 60 / bpm;          // 秒/拍
    const phraseDuration = beatDuration * 8; // 8拍 = 一个舞蹈短句

    this._checkAbort();
    onProgress('正在生成分割点...', 85);

    // 找第一个强 onset 作为对齐起点
    const threshold = this._percentile(onset, 85);
    let firstOnset = 0;
    for (let i = 0; i < numFrames; i++) {
      if (onset[i] > threshold) {
        firstOnset = (i * hopSamples) / sampleRate;
        break;
      }
    }

    // 每个 phrase 边界生成一个分割点
    const boundaries = [];
    let t = firstOnset + phraseDuration;
    while (t < duration - phraseDuration * 0.5) {
      boundaries.push({ time: Math.round(t * 10) / 10 });
      t += phraseDuration;
    }

    onProgress('分析完成', 100);
    return { bpm: Math.round(bpm), boundaries };
  },

  // 用自相关法估算 BPM（范围 60–180）
  _estimateBPM(onset, fps) {
    const minLag = Math.floor(fps * 60 / 180);
    const maxLag = Math.ceil(fps * 60 / 60);
    const analyzeFrames = Math.min(onset.length, Math.floor(fps * 30)); // 取前30秒

    let bestCorr = -1;
    let bestLag = Math.round(fps * 60 / 120); // 默认 120 BPM

    for (let lag = minLag; lag <= maxLag; lag++) {
      let corr = 0;
      for (let i = 0; i < analyzeFrames - lag; i++) {
        corr += onset[i] * onset[i + lag];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }

    let bpm = (fps * 60) / bestLag;
    // 归一化到 60–180 区间（处理倍频问题）
    while (bpm < 60) bpm *= 2;
    while (bpm > 180) bpm /= 2;
    return bpm;
  },

  _percentile(arr, p) {
    const sorted = Array.from(arr).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * p / 100)];
  }
};
