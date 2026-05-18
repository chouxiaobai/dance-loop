/**
 * 主应用入口
 * 整合所有模块，处理用户交互
 */

const App = {
  // DOM 元素引用
  elements: {},

  // 应用状态
  state: {
    currentSegmentIndex: -1,  // 当前选中的片段索引
    segments: [],             // 片段列表
    blobUrl: null,            // 当前视频的 Blob URL
    isAnalyzing: false,       // AI 分析中
  },

  /**
   * 初始化应用
   */
  init() {
    console.log('Dance Loop 启动...');

    // 获取 DOM 元素
    this.getElements();

    // 初始化国际化
    I18n.init();

    // 初始化各模块
    this.initPlayer();
    this.initTimeline();

    // 绑定事件（包含上传和更换视频）
    this.bindEvents();

    console.log('应用初始化完成');
  },

  /**
   * 获取 DOM 元素引用
   */
  getElements() {
    this.elements = {
      // 上传相关
      uploadSection: document.getElementById('uploadSection'),
      playerSection: document.getElementById('playerSection'),
      videoFileInput: document.getElementById('videoFileInput'),
      btnChangeVideo: document.getElementById('btnChangeVideo'),

      // 视频相关
      video: document.getElementById('videoPlayer'),
      videoContainer: document.getElementById('videoContainer'),
      bigPlayBtn: document.getElementById('bigPlayBtn'),
      bigPlayIcon: document.getElementById('bigPlayIcon'),

      // 时间显示
      currentTimeDisplay: document.getElementById('currentTimeDisplay'),
      totalTimeDisplay: document.getElementById('totalTimeDisplay'),

      // 时间轴
      timeline: document.getElementById('timeline'),
      timelineProgress: document.getElementById('timelineProgress'),
      timelinePlayhead: document.getElementById('timelinePlayhead'),
      timelineMarkers: document.getElementById('timelineMarkers'),
      segmentHighlight: document.getElementById('segmentHighlight'),

      // 控制按钮
      btnPlay: document.getElementById('btnPlay'),
      btnPrevSegment: document.getElementById('btnPrevSegment'),
      btnNextSegment: document.getElementById('btnNextSegment'),
      btnLoop: document.getElementById('btnLoop'),
      loopCountSelect: document.getElementById('loopCountSelect'),
      btnMirror: document.getElementById('btnMirror'),
      btnBack5: document.getElementById('btnBack5'),
      btnForward5: document.getElementById('btnForward5'),
      btnStepBack: document.getElementById('btnStepBack'),
      btnStepForward: document.getElementById('btnStepForward'),
      btnFullscreen: document.getElementById('btnFullscreen'),
      btnAddMarkerNow: document.getElementById('btnAddMarkerNow'),
      speedSelect: document.getElementById('speedSelect'),

      // 片段信息
      segmentName: document.getElementById('segmentName'),
      segmentStartTime: document.getElementById('segmentStartTime'),
      segmentEndTime: document.getElementById('segmentEndTime'),
      segmentList: document.getElementById('segmentList'),
      segmentCount: document.getElementById('segmentCount'),
      btnDeleteSegment: document.getElementById('btnDeleteSegment'),

      // 操作按钮
      btnExport: document.getElementById('btnExport'),
      btnClear: document.getElementById('btnClear'),

      // AI自动分析
      btnAutoAnalyze: document.getElementById('btnAutoAnalyze'),
      analysisProgress: document.getElementById('analysisProgress'),
      analysisStatus: document.getElementById('analysisStatus'),
      analysisPercent: document.getElementById('analysisPercent'),
      analysisBar: document.getElementById('analysisBar'),
    };
  },

  /**
   * 初始化播放器
   */
  initPlayer() {
    Player.init(this.elements.video, this.elements.videoContainer);

    // 播放器回调
    Player.on('onTimeUpdate', (currentTime) => {
      this.onTimeUpdate(currentTime);
    });

    Player.on('onPlayStateChange', (isPlaying) => {
      this.updatePlayButton(isPlaying);
    });

    // 有限循环跑完
    Player.on('onLoopFinished', (n) => {
      alert(I18n.t('player.loopFinished', { n }));
    });

    // 视频加载完成后设置时长，并加载保存的数据
    this.elements.video.addEventListener('loadedmetadata', () => {
      const duration = Player.getDuration();
      Timeline.setDuration(duration);
      this.elements.totalTimeDisplay.textContent = Player.formatTime(duration);
      this.loadSavedData();
    });
  },

  /**
   * 初始化时间轴
   */
  initTimeline() {
    Timeline.init({
      timeline: this.elements.timeline,
      progress: this.elements.timelineProgress,
      playhead: this.elements.timelinePlayhead,
      markers: this.elements.timelineMarkers,
      segmentHighlight: this.elements.segmentHighlight,
    });

    // 时间轴回调
    Timeline.on('onTimelineClick', (time) => {
      Timeline.addMarker(time);
      this.updateSegmentList();
      this.saveData();
    });

    Timeline.on('onMarkerAdd', () => {
      this.updateSegmentList();
    });

    Timeline.on('onMarkerRemove', () => {
      this.updateSegmentList();
      this.saveData();
    });

    Timeline.on('onMarkerClick', (marker) => {
      Player.seekTo(marker.time);
    });
  },

  /**
   * 绑定事件
   */
  bindEvents() {
    // 视频文件选择
    this.elements.videoFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) this.loadVideoFile(file);
    });

    // 拖拽上传支持
    const uploadZone = this.elements.uploadSection.querySelector('.upload-zone');
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('drag-over');
    });
    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('drag-over');
    });
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('video/')) {
        this.loadVideoFile(file);
      }
    });

    // 更换视频
    this.elements.btnChangeVideo.addEventListener('click', () => {
      this.changeVideo();
    });

    // 播放/暂停
    this.elements.btnPlay.addEventListener('click', () => {
      Player.togglePlay();
    });

    // 中央大播放按钮
    this.elements.bigPlayBtn.addEventListener('click', () => {
      Player.togglePlay();
    });

    // 视频点击也可以播放/暂停
    this.elements.video.addEventListener('click', (e) => {
      if (e.target === this.elements.video) {
        Player.togglePlay();
      }
    });

    // 上一段
    this.elements.btnPrevSegment.addEventListener('click', () => {
      this.navigateSegment(-1);
    });

    // 下一段
    this.elements.btnNextSegment.addEventListener('click', () => {
      this.navigateSegment(1);
    });

    // 循环
    this.elements.btnLoop.addEventListener('click', () => {
      const isLooping = Player.toggleLoop();
      this.elements.btnLoop.classList.toggle('btn-active', isLooping);
    });

    // 循环次数
    this.elements.loopCountSelect.addEventListener('change', (e) => {
      Player.setLoopMaxCount(e.target.value);
    });

    // 镜像
    this.elements.btnMirror.addEventListener('click', () => {
      const isMirrored = Player.toggleMirror();
      this.elements.btnMirror.classList.toggle('btn-active', isMirrored);
    });

    // 速度选择
    this.elements.speedSelect.addEventListener('change', (e) => {
      Player.setPlaybackRate(parseFloat(e.target.value));
    });

    // 后退5秒
    this.elements.btnBack5.addEventListener('click', () => {
      Player.seekRelative(-5);
    });

    // 前进5秒
    this.elements.btnForward5.addEventListener('click', () => {
      Player.seekRelative(5);
    });

    // 上一帧
    this.elements.btnStepBack.addEventListener('click', () => {
      Player.stepFrame(-1);
    });

    // 下一帧
    this.elements.btnStepForward.addEventListener('click', () => {
      Player.stepFrame(1);
    });

    // 标记此刻(在当前播放位置打点)
    this.elements.btnAddMarkerNow.addEventListener('click', () => {
      const t = Player.getCurrentTime();
      Timeline.addMarker(t);
      this.updateSegmentList();
      this.saveData();
    });

    // 全屏切换
    this.elements.btnFullscreen.addEventListener('click', () => {
      const video = this.elements.video;
      const container = this.elements.videoContainer;
      const fsElement = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      const req = container.requestFullscreen || container.webkitRequestFullscreen;
      if (req) {
        req.call(container);
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    });

    // 全屏状态变化 → 更新按钮文字
    const updateFullscreenLabel = () => {
      const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const labelEl = this.elements.btnFullscreen.querySelector('[data-i18n]');
      if (labelEl) {
        labelEl.dataset.i18n = inFs ? 'player.exitFullscreen' : 'player.fullscreen';
        labelEl.textContent = I18n.t(labelEl.dataset.i18n);
      }
      this.elements.btnFullscreen.classList.toggle('btn-active', inFs);
    };
    document.addEventListener('fullscreenchange', updateFullscreenLabel);
    document.addEventListener('webkitfullscreenchange', updateFullscreenLabel);

    // 删除当前片段终点的分割点(=合并到下一段)
    this.elements.btnDeleteSegment.addEventListener('click', () => {
      this.deleteCurrentSegmentMarker();
    });

    // 片段名称修改(实时,带防抖)
    let segmentNameDebounce = null;
    this.elements.segmentName.addEventListener('input', (e) => {
      const newName = e.target.value;
      clearTimeout(segmentNameDebounce);
      segmentNameDebounce = setTimeout(() => {
        this.updateCurrentSegmentName(newName);
      }, 300);
    });

    // 导出
    this.elements.btnExport.addEventListener('click', () => {
      this.exportData();
    });

    // 清除
    this.elements.btnClear.addEventListener('click', () => {
      if (confirm(I18n.t('confirm.clear'))) {
        Timeline.clearMarkers();
        this.updateSegmentList();
        Storage.clear();
        this.state.currentSegmentIndex = -1;
        this.clearSegmentInfo();
      }
    });

    // AI自动分析 / 取消
    if (this.elements.btnAutoAnalyze) {
      this.elements.btnAutoAnalyze.addEventListener('click', () => {
        if (this.state.isAnalyzing) {
          AudioAnalyzer.abort();
        } else {
          this.runAutoAnalysis();
        }
      });
    }

    // 语言切换
    document.getElementById('btnLangToggle').addEventListener('click', () => {
      I18n.toggle();
      this.updateSegmentList();
    });

    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      this.handleKeyboard(e);
    });
  },

  /**
   * 加载视频文件
   */
  loadVideoFile(file) {
    // 释放旧的 Blob URL
    if (this.state.blobUrl) {
      URL.revokeObjectURL(this.state.blobUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    this.state.blobUrl = blobUrl;

    // 重置播放器和时间轴状态
    Player.pause();
    Timeline.clearMarkers();
    this.state.currentSegmentIndex = -1;
    this.elements.currentTimeDisplay.textContent = '00:00';
    this.elements.totalTimeDisplay.textContent = '00:00';

    // 设置视频源（loadedmetadata 会触发 loadSavedData）
    this.elements.video.src = blobUrl;

    // 显示播放器，隐藏上传界面
    this.elements.uploadSection.classList.add('hidden');
    this.elements.playerSection.classList.remove('hidden');

    // 重置文件输入（允许重复选同一文件）
    this.elements.videoFileInput.value = '';
  },

  /**
   * 更换视频：清空状态，回到上传界面
   */
  changeVideo() {
    Player.pause();

    // 释放 Blob URL
    if (this.state.blobUrl) {
      URL.revokeObjectURL(this.state.blobUrl);
      this.state.blobUrl = null;
    }

    // 清空视频
    this.elements.video.src = '';

    // 清空片段标记
    Timeline.clearMarkers();
    this.updateSegmentList();
    this.state.currentSegmentIndex = -1;
    this.clearSegmentInfo();

    // 回到上传界面
    this.elements.playerSection.classList.add('hidden');
    this.elements.uploadSection.classList.remove('hidden');
  },

  /**
   * 时间更新回调
   */
  onTimeUpdate(currentTime) {
    // 更新时间显示(0.1s 精度,方便对齐动作)
    this.elements.currentTimeDisplay.textContent = Player.formatTime(currentTime, 1);

    // 更新时间轴进度
    Timeline.updateProgress(currentTime);
  },

  /**
   * 更新播放按钮状态
   */
  updatePlayButton(isPlaying) {
    this.elements.btnPlay.textContent = isPlaying ? I18n.t('player.pause') : I18n.t('player.play');

    // 控制中央大播放按钮的显示/隐藏
    if (isPlaying) {
      this.elements.bigPlayBtn.style.opacity = '0';
      this.elements.bigPlayBtn.style.pointerEvents = 'none';
    } else {
      this.elements.bigPlayBtn.style.opacity = '1';
      this.elements.bigPlayBtn.style.pointerEvents = 'auto';
    }
  },

  /**
   * 更新片段列表
   */
  updateSegmentList() {
    const ranges = Timeline.getSegmentRanges();
    this.state.segments = ranges;

    this.elements.segmentCount.textContent = I18n.t('segment.count', { n: ranges.length });

    if (ranges.length === 0) {
      this.elements.segmentList.innerHTML = `
        <p class="text-slate-500 text-sm text-center py-4">
          ${I18n.t('segment.empty')}
        </p>
      `;
      return;
    }

    this.elements.segmentList.innerHTML = ranges.map((range, index) => `
      <div class="segment-item p-3 rounded-lg cursor-pointer ${index === this.state.currentSegmentIndex ? 'active' : ''}"
           data-index="${index}">
        <div class="flex items-center justify-between">
          <span class="font-medium">${range.name}</span>
          <span class="text-xs text-slate-400">
            ${Player.formatTime(range.startTime, 1)} - ${Player.formatTime(range.endTime, 1)}
          </span>
        </div>
      </div>
    `).join('');

    // 绑定点击事件
    this.elements.segmentList.querySelectorAll('.segment-item').forEach(item => {
      item.addEventListener('click', () => {
        const index = parseInt(item.dataset.index);
        this.selectSegment(index);
      });
    });
  },

  /**
   * 选择片段
   */
  selectSegment(index) {
    const ranges = Timeline.getSegmentRanges();
    if (index < 0 || index >= ranges.length) return;

    this.state.currentSegmentIndex = index;
    const range = ranges[index];

    console.log('selectSegment:', index, range.startTime, '-', range.endTime);

    Player.pause();
    Player.setCurrentSegment({
      startTime: range.startTime,
      endTime: range.endTime
    });

    // 高亮时间轴
    Timeline.highlightSegment({
      startTime: range.startTime,
      endTime: range.endTime
    });

    // 更新片段信息
    this.elements.segmentName.value = range.name;
    this.elements.segmentStartTime.textContent = Player.formatTime(range.startTime, 1);
    this.elements.segmentEndTime.textContent = Player.formatTime(range.endTime, 1);
    this.elements.btnDeleteSegment.classList.remove('hidden');

    // 更新列表样式
    this.updateSegmentList();

    // 等 seek 完成后再播放
    Player.setLoop(true);
    this.elements.btnLoop.classList.add('btn-active');
    this.elements.video.addEventListener('seeked', () => {
      Player.play();
    }, { once: true });
  },

  /**
   * 导航到上/下一段
   */
  navigateSegment(direction) {
    const ranges = Timeline.getSegmentRanges();
    if (ranges.length === 0) return;

    let newIndex = this.state.currentSegmentIndex + direction;

    // 边界处理
    if (newIndex < 0) newIndex = ranges.length - 1;
    if (newIndex >= ranges.length) newIndex = 0;

    this.selectSegment(newIndex);
  },

  /**
   * 更新当前片段名称
   */
  updateCurrentSegmentName(name) {
    if (this.state.currentSegmentIndex < 0) return;

    const ranges = Timeline.getSegmentRanges();
    const range = ranges[this.state.currentSegmentIndex];

    // 找到对应的分割点并更新名称
    const marker = Timeline.segments.find(m => Math.abs(m.time - range.endTime) < 0.1);
    if (marker) {
      Timeline.updateMarkerName(marker.id, name);
    }

    this.updateSegmentList();
    this.saveData();
  },

  /**
   * 清除片段信息显示
   */
  clearSegmentInfo() {
    this.elements.segmentName.value = '';
    this.elements.segmentStartTime.textContent = '--:--';
    this.elements.segmentEndTime.textContent = '--:--';
    this.elements.btnDeleteSegment.classList.add('hidden');
    Timeline.highlightSegment(null);
  },

  /**
   * 删除当前片段的终点分割点(=合并到下一段)
   */
  deleteCurrentSegmentMarker() {
    if (this.state.currentSegmentIndex < 0) return;
    const ranges = Timeline.getSegmentRanges();
    const range = ranges[this.state.currentSegmentIndex];
    if (!range) return;

    // 该片段的终点是某个 marker;最后一段终点是视频末尾(没有 marker 可删)
    const marker = Timeline.segments.find(m => Math.abs(m.time - range.endTime) < 0.1);
    if (!marker) {
      // 当前片段是最后一段,终点是视频结尾,没有可删的分割点
      // 改为删除该片段的起点 marker(即与上一段合并)
      const startMarker = Timeline.segments.find(m => Math.abs(m.time - range.startTime) < 0.1);
      if (!startMarker) return;
      if (!confirm(I18n.t('confirm.deleteMarker'))) return;
      Timeline.removeMarker(startMarker.id);
    } else {
      if (!confirm(I18n.t('confirm.deleteMarker'))) return;
      Timeline.removeMarker(marker.id);
    }

    this.updateSegmentList();
    this.saveData();
    this.state.currentSegmentIndex = -1;
    this.clearSegmentInfo();
    Player.setCurrentSegment(null);
  },

  /**
   * 保存数据
   */
  saveData() {
    const data = {
      segments: Timeline.getMarkers(),
      playerState: {
        isMirrored: Player.state.isMirrored,
        playbackRate: Player.state.playbackRate,
      }
    };
    Storage.save(data);
  },

  /**
   * 加载保存的数据（在视频元数据加载完成后调用）
   */
  loadSavedData() {
    const data = Storage.load();

    if (!data) return;

    // 恢复分割点
    if (data.segments && data.segments.length > 0) {
      Timeline.setMarkers(data.segments);
      this.updateSegmentList();
    }

    // 恢复播放器状态
    if (data.playerState) {
      if (data.playerState.isMirrored) {
        Player.setMirror(true);
        this.elements.btnMirror.classList.add('btn-active');
      }
      if (data.playerState.playbackRate) {
        Player.setPlaybackRate(data.playerState.playbackRate);
        this.elements.speedSelect.value = data.playerState.playbackRate;
      }
    }

    console.log('已加载保存的数据');
  },

  /**
   * 导出数据
   */
  exportData() {
    const timestamp = Date.now();
    const data = {
      exportTime: new Date().toISOString(),
      segments: Timeline.getMarkers(),
      segmentRanges: Timeline.getSegmentRanges(),
    };

    const filename = I18n.t('export.filename', { t: timestamp });
    Storage.exportToFile(data, filename);
  },

  /**
   * 键盘快捷键处理
   */
  handleKeyboard(e) {
    // 如果正在输入，不处理快捷键
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    // 仅在视频加载后处理
    if (this.elements.playerSection.classList.contains('hidden')) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        Player.togglePlay();
        break;
      case 'ArrowLeft':
        Player.seekRelative(-5);
        break;
      case 'ArrowRight':
        Player.seekRelative(5);
        break;
      case 'ArrowUp':
        this.navigateSegment(-1);
        break;
      case 'ArrowDown':
        this.navigateSegment(1);
        break;
      case 'KeyM':
        this.elements.btnMirror.click();
        break;
      case 'KeyL':
        this.elements.btnLoop.click();
        break;
    }
  },

  /**
   * 运行AI自动分析
   */
  async runAutoAnalysis() {
    // 检查模块是否加载
    if (typeof AudioAnalyzer === 'undefined') {
      alert(I18n.t('alert.analyzerError'));
      return;
    }

    // 确认是否覆盖现有分割点
    if (Timeline.getMarkers().length > 0) {
      if (!confirm(I18n.t('confirm.autoAnalyze'))) {
        return;
      }
      Timeline.clearMarkers();
    }

    // 进入分析状态:按钮变为"取消"
    this.state.isAnalyzing = true;
    this.elements.analysisProgress.classList.remove('hidden');
    this.elements.btnAutoAnalyze.innerHTML = `<span>${I18n.t('player.cancelAnalyze')}</span>`;

    const restoreButton = () => {
      this.state.isAnalyzing = false;
      this.elements.analysisProgress.classList.add('hidden');
      this.elements.btnAutoAnalyze.innerHTML = `<span>🎵</span> <span data-i18n="player.autoSplit">${I18n.t('player.autoSplit')}</span>`;
    };

    try {
      const videoSrc = this.elements.video.currentSrc || this.elements.video.src;
      const analysisResult = await AudioAnalyzer.analyze(
        videoSrc,
        (status, percent) => this.updateAnalysisProgress(status, percent)
      );

      if (!analysisResult.boundaries || analysisResult.boundaries.length === 0) {
        throw new Error(I18n.t('alert.noBoundaries'));
      }

      Timeline.clearMarkers();
      analysisResult.boundaries.forEach((boundary, index) => {
        Timeline.addMarker(boundary.time, I18n.t('segment.defaultName', { n: index + 1 }));
      });

      this.updateSegmentList();
      this.saveData();

      setTimeout(() => {
        restoreButton();
        alert(I18n.t('alert.analysisDone', { n: analysisResult.boundaries.length }));
      }, 500);

    } catch (error) {
      restoreButton();
      if (error && error.name === 'AbortError') {
        // 用户主动取消,静默
        console.log('AI 分析已取消');
        return;
      }
      console.error('自动分析失败:', error);
      alert(I18n.t('alert.analysisFailed') + error.message);
    }
  },

  /**
   * 更新分析进度显示
   */
  updateAnalysisProgress(status, percent) {
    this.elements.analysisStatus.textContent = status;
    this.elements.analysisPercent.textContent = Math.round(percent) + '%';
    this.elements.analysisBar.style.width = percent + '%';
  }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// 导出（全局变量）
window.App = App;
