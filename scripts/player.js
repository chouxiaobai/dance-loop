/**
 * 播放器控制模块
 * 处理视频播放、暂停、速度控制、镜像等功能
 */

const Player = {
  video: null,
  videoContainer: null,
  
  // 播放状态
  state: {
    isPlaying: false,
    isLooping: false,
    isMirrored: false,
    playbackRate: 1,
    currentSegment: null,  // 当前选中的片段 { startTime, endTime }
    isSwitching: false,    // 切换片段中，暂停循环检查
    loopMaxCount: 0,       // 0 = 无限循环, >0 = 循环 N 次后停
    loopRemaining: 0,      // 剩余循环次数(从 loopMaxCount 递减)
  },

  // 回调函数
  callbacks: {
    onTimeUpdate: null,
    onPlayStateChange: null,
    onSegmentEnd: null,
    onLoopFinished: null,  // 有限循环跑完后触发
  },
  
  /**
   * 初始化播放器
   * @param {HTMLVideoElement} videoElement - 视频元素
   * @param {HTMLElement} containerElement - 视频容器元素
   */
  init(videoElement, containerElement) {
    this.video = videoElement;
    this.videoContainer = containerElement;
    
    // 绑定事件
    this.bindEvents();
    
    console.log('播放器初始化完成');
  },
  
  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 时间更新事件
    this.video.addEventListener('timeupdate', () => {
      // 循环检查：切换片段期间跳过
      if (this.state.isLooping && this.state.currentSegment && !this.state.isSwitching) {
        if (this.video.currentTime >= this.state.currentSegment.endTime) {
          // 有限循环：递减剩余次数,跑完则暂停
          if (this.state.loopMaxCount > 0) {
            this.state.loopRemaining--;
            if (this.state.loopRemaining <= 0) {
              this.video.pause();
              this.state.loopRemaining = this.state.loopMaxCount; // 重置,便于再次播放
              if (this.callbacks.onLoopFinished) {
                this.callbacks.onLoopFinished(this.state.loopMaxCount);
              }
              return;
            }
          }
          this.video.currentTime = this.state.currentSegment.startTime;
          if (this.callbacks.onSegmentEnd) {
            this.callbacks.onSegmentEnd();
          }
        }
      }

      try {
        if (this.callbacks.onTimeUpdate) {
          this.callbacks.onTimeUpdate(this.video.currentTime);
        }
      } catch (e) {
        console.error('onTimeUpdate error:', e);
      }
    });

    // seek 完成后解除切换锁定
    this.video.addEventListener('seeked', () => {
      this.state.isSwitching = false;
    });
    
    // 播放状态变化
    this.video.addEventListener('play', () => {
      this.state.isPlaying = true;
      if (this.callbacks.onPlayStateChange) {
        this.callbacks.onPlayStateChange(true);
      }
    });
    
    this.video.addEventListener('pause', () => {
      this.state.isPlaying = false;
      if (this.callbacks.onPlayStateChange) {
        this.callbacks.onPlayStateChange(false);
      }
    });
    
    // 视频加载完成
    this.video.addEventListener('loadedmetadata', () => {
      console.log('视频加载完成，时长:', this.video.duration);
    });
    
    // 视频结束
    this.video.addEventListener('ended', () => {
      if (this.state.isLooping && this.state.currentSegment) {
        this.video.currentTime = this.state.currentSegment.startTime;
        this.video.play();
      } else {
        this.state.isPlaying = false;
        if (this.callbacks.onPlayStateChange) {
          this.callbacks.onPlayStateChange(false);
        }
      }
    });
  },
  
  /**
   * 播放/暂停切换
   */
  togglePlay() {
    if (this.video.paused) {
      this.video.play();
    } else {
      this.video.pause();
    }
  },
  
  /**
   * 播放
   */
  play() {
    this.video.play();
  },
  
  /**
   * 暂停
   */
  pause() {
    this.video.pause();
  },
  
  /**
   * 跳转到指定时间
   * @param {number} time - 时间（秒）
   */
  seekTo(time) {
    this.video.currentTime = Math.max(0, Math.min(time, this.video.duration));
  },
  
  /**
   * 相对跳转
   * @param {number} delta - 时间偏移量（秒），正数前进，负数后退
   */
  seekRelative(delta) {
    this.seekTo(this.video.currentTime + delta);
  },
  
  /**
   * 设置播放速度
   * @param {number} rate - 播放速度（0.25, 0.5, 0.75, 1）
   */
  setPlaybackRate(rate) {
    this.video.playbackRate = rate;
    this.state.playbackRate = rate;
    console.log('播放速度设置为:', rate);
  },
  
  /**
   * 切换镜像模式
   */
  toggleMirror() {
    this.state.isMirrored = !this.state.isMirrored;
    this.videoContainer.classList.toggle('mirrored', this.state.isMirrored);
    console.log('镜像模式:', this.state.isMirrored ? '开启' : '关闭');
    return this.state.isMirrored;
  },
  
  /**
   * 设置镜像模式
   * @param {boolean} mirrored - 是否镜像
   */
  setMirror(mirrored) {
    this.state.isMirrored = mirrored;
    this.videoContainer.classList.toggle('mirrored', mirrored);
  },
  
  /**
   * 切换循环模式
   */
  toggleLoop() {
    this.state.isLooping = !this.state.isLooping;
    if (this.state.isLooping) {
      this.state.loopRemaining = this.state.loopMaxCount;
    }
    console.log('循环模式:', this.state.isLooping ? '开启' : '关闭');
    return this.state.isLooping;
  },

  /**
   * 设置循环模式
   * @param {boolean} looping - 是否循环
   */
  setLoop(looping) {
    this.state.isLooping = looping;
    if (looping) {
      this.state.loopRemaining = this.state.loopMaxCount;
    }
  },

  /**
   * 设置循环最大次数(0 = 无限)
   */
  setLoopMaxCount(count) {
    this.state.loopMaxCount = Math.max(0, parseInt(count, 10) || 0);
    this.state.loopRemaining = this.state.loopMaxCount;
  },

  /**
   * 帧步进(逐帧前进/后退)
   * 假设 30fps(消费级舞蹈视频常见值);精确帧数需 video.getVideoPlaybackQuality
   * @param {number} direction - 1 = 下一帧, -1 = 上一帧
   */
  stepFrame(direction = 1) {
    this.pause();
    const delta = (1 / 30) * direction;
    this.seekTo(this.video.currentTime + delta);
  },
  
  /**
   * 设置当前播放片段
   * @param {object|null} segment - 片段对象 { startTime, endTime } 或 null
   */
  setCurrentSegment(segment) {
    this.state.isSwitching = true;
    this.state.currentSegment = segment;
    // 切片段时重置循环剩余次数,新的循环从头开始计
    this.state.loopRemaining = this.state.loopMaxCount;
    if (segment) {
      this.video.currentTime = segment.startTime;
    }
  },
  
  /**
   * 获取当前播放时间
   * @returns {number} 当前时间（秒）
   */
  getCurrentTime() {
    return this.video.currentTime;
  },
  
  /**
   * 获取视频总时长
   * @returns {number} 总时长（秒）
   */
  getDuration() {
    return this.video.duration || 0;
  },
  
  /**
   * 格式化时间
   * @param {number} seconds - 秒数
   * @param {number} precision - 小数位数(0 = mm:ss, 1 = mm:ss.t)
   * @returns {string} 格式化的时间字符串
   */
  formatTime(seconds, precision = 0) {
    if (isNaN(seconds) || seconds < 0) {
      return precision > 0 ? '00:00.0' : '00:00';
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const intSecs = Math.floor(secs);
    const minsStr = mins.toString().padStart(2, '0');
    const secsStr = intSecs.toString().padStart(2, '0');
    if (precision === 0) return `${minsStr}:${secsStr}`;
    const decimal = Math.floor((secs - intSecs) * Math.pow(10, precision));
    return `${minsStr}:${secsStr}.${decimal.toString().padStart(precision, '0')}`;
  },
  
  /**
   * 设置回调函数
   * @param {string} event - 事件名称
   * @param {function} callback - 回调函数
   */
  on(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }
};

// 导出（全局变量）
window.Player = Player;
