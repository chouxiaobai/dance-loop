/**
 * 时间轴模块
 * 处理分割点的添加、删除、显示
 */

const Timeline = {
  // DOM元素
  elements: {
    timeline: null,
    progress: null,
    playhead: null,
    markers: null,
    segmentHighlight: null,
  },
  
  // 分割数据
  segments: [],  // [{ id, time, name }]
  
  // 状态
  duration: 0,
  
  // 回调
  callbacks: {
    onMarkerAdd: null,
    onMarkerRemove: null,
    onMarkerClick: null,
    onTimelineClick: null,
  },
  
  /**
   * 初始化时间轴
   * @param {object} elements - DOM元素对象
   */
  init(elements) {
    this.elements = elements;
    this.bindEvents();
    console.log('时间轴初始化完成');
  },
  
  /**
   * 将鼠标/触摸 X 坐标转换为时间
   */
  getTimeFromClientX(clientX) {
    const rect = this.elements.timeline.getBoundingClientRect();
    const percent = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, percent)) * this.duration;
  },

  /**
   * 绑定事件（鼠标 + 触摸）
   */
  bindEvents() {
    // 鼠标点击时间轴添加分割点
    this.elements.timeline.addEventListener('click', (e) => {
      if (e.target.classList.contains('timeline-marker')) return;
      const time = this.getTimeFromClientX(e.clientX);
      if (this.callbacks.onTimelineClick) {
        this.callbacks.onTimelineClick(time);
      }
    });

    // 触摸支持：记录触摸起点
    this.elements.timeline.addEventListener('touchstart', (e) => {
      this._touchStartX = e.touches[0].clientX;
      this._touchStartY = e.touches[0].clientY;
    }, { passive: true });

    // 触摸结束：判断是否为点击（非滑动），复用 mouse 事件逻辑
    this.elements.timeline.addEventListener('touchend', (e) => {
      if (e.target.classList.contains('timeline-marker')) return;
      const touch = e.changedTouches[0];
      const dx = Math.abs(touch.clientX - (this._touchStartX || 0));
      const dy = Math.abs(touch.clientY - (this._touchStartY || 0));
      if (dx < 10 && dy < 10) {
        e.preventDefault();
        const time = this.getTimeFromClientX(touch.clientX);
        if (this.callbacks.onTimelineClick) {
          this.callbacks.onTimelineClick(time);
        }
      }
    });
  },
  
  /**
   * 设置视频时长
   * @param {number} duration - 时长（秒）
   */
  setDuration(duration) {
    this.duration = duration;
  },
  
  /**
   * 添加分割点
   * @param {number} time - 时间点（秒）
   * @param {string} name - 分割点名称（可选）
   * @returns {object} 添加的分割点
   */
  addMarker(time, name = '') {
    const id = `marker_${Date.now()}`;
    const marker = {
      id,
      time: Math.round(time * 10) / 10,  // 保留一位小数
      name: name || this.generateDefaultName(time)
    };
    
    this.segments.push(marker);
    this.sortMarkers();
    this.renderMarkers();
    
    if (this.callbacks.onMarkerAdd) {
      this.callbacks.onMarkerAdd(marker);
    }
    
    console.log('添加分割点:', marker);
    return marker;
  },
  
  /**
   * 删除分割点
   * @param {string} markerId - 分割点ID
   */
  removeMarker(markerId) {
    const index = this.segments.findIndex(s => s.id === markerId);
    if (index !== -1) {
      const removed = this.segments.splice(index, 1)[0];
      this.renderMarkers();
      
      if (this.callbacks.onMarkerRemove) {
        this.callbacks.onMarkerRemove(removed);
      }
      
      console.log('删除分割点:', removed);
    }
  },
  
  /**
   * 清除所有分割点
   */
  clearMarkers() {
    this.segments = [];
    this.renderMarkers();
    console.log('清除所有分割点');
  },
  
  /**
   * 更新分割点名称
   * @param {string} markerId - 分割点ID
   * @param {string} name - 新名称
   */
  updateMarkerName(markerId, name) {
    const marker = this.segments.find(s => s.id === markerId);
    if (marker) {
      marker.name = name;
      this.renderMarkers();
    }
  },
  
  /**
   * 排序分割点（按时间）
   */
  sortMarkers() {
    this.segments.sort((a, b) => a.time - b.time);
  },
  
  /**
   * 生成默认名称
   * @returns {string} 默认名称（动作N，N为当前标记总数+1）
   */
  generateDefaultName() {
    return `动作${this.segments.length + 1}`;
  },
  
  /**
   * 渲染分割点到时间轴
   */
  renderMarkers() {
    this.elements.markers.innerHTML = '';
    
    this.segments.forEach(marker => {
      const percent = (marker.time / this.duration) * 100;
      
      const markerEl = document.createElement('div');
      markerEl.className = 'timeline-marker';
      markerEl.style.left = `${percent}%`;
      markerEl.dataset.id = marker.id;
      markerEl.title = `${marker.name} (${this.formatTime(marker.time)})`;
      
      // 单击选中
      markerEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.callbacks.onMarkerClick) {
          this.callbacks.onMarkerClick(marker);
        }
      });
      
      // 双击删除
      markerEl.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (confirm(`确定删除分割点 "${marker.name}" 吗？`)) {
          this.removeMarker(marker.id);
        }
      });
      
      this.elements.markers.appendChild(markerEl);
    });
  },
  
  /**
   * 更新播放进度
   * @param {number} currentTime - 当前播放时间
   */
  updateProgress(currentTime) {
    if (this.duration <= 0) return;
    
    const percent = (currentTime / this.duration) * 100;
    this.elements.progress.style.width = `${percent}%`;
    this.elements.playhead.style.left = `${percent}%`;
  },
  
  /**
   * 高亮显示当前片段
   * @param {object|null} segment - 片段 { startTime, endTime } 或 null
   */
  highlightSegment(segment) {
    if (!segment) {
      this.elements.segmentHighlight.style.display = 'none';
      return;
    }
    
    const startPercent = (segment.startTime / this.duration) * 100;
    const endPercent = (segment.endTime / this.duration) * 100;
    
    this.elements.segmentHighlight.style.display = 'block';
    this.elements.segmentHighlight.style.left = `${startPercent}%`;
    this.elements.segmentHighlight.style.width = `${endPercent - startPercent}%`;
  },
  
  /**
   * 获取所有分割点
   * @returns {array} 分割点数组
   */
  getMarkers() {
    return [...this.segments];
  },
  
  /**
   * 设置分割点数据（用于加载）
   * @param {array} markers - 分割点数组
   */
  setMarkers(markers) {
    this.segments = markers || [];
    this.sortMarkers();
    this.renderMarkers();
  },
  
  /**
   * 获取片段列表（由分割点划分的区间）
   * @returns {array} 片段列表 [{ startTime, endTime, name }]
   */
  getSegmentRanges() {
    if (this.segments.length === 0) {
      return [];
    }
    
    const ranges = [];
    const times = [0, ...this.segments.map(m => m.time), this.duration];
    
    for (let i = 0; i < times.length - 1; i++) {
      const startTime = times[i];
      const endTime = times[i + 1];
      const marker = this.segments[i];  // 该片段结束点的分割点
      
      ranges.push({
        id: `range_${i}`,
        startTime,
        endTime,
        name: marker ? marker.name : `动作${i + 1}`,
      });
    }
    
    return ranges;
  },
  
  /**
   * 根据时间获取当前所在的片段
   * @param {number} currentTime - 当前时间
   * @returns {object|null} 片段对象或null
   */
  getCurrentRange(currentTime) {
    const ranges = this.getSegmentRanges();
    return ranges.find(r => currentTime >= r.startTime && currentTime < r.endTime) || null;
  },
  
  /**
   * 格式化时间(委托给 Player.formatTime 保持一致性)
   * @param {number} seconds - 秒数
   * @param {number} precision - 小数位数
   */
  formatTime(seconds, precision = 1) {
    return (typeof Player !== 'undefined') ? Player.formatTime(seconds, precision) : (() => {
      if (isNaN(seconds) || seconds < 0) return '00:00';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    })();
  },
  
  /**
   * 设置回调
   * @param {string} event - 事件名
   * @param {function} callback - 回调函数
   */
  on(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }
};

// 导出（全局变量）
window.Timeline = Timeline;
