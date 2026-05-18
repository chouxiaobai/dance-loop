/**
 * 国际化模块
 * 支持中英文切换，基于 data-i18n 属性自动替换文本
 */

const I18n = {
  currentLang: 'zh',

  translations: {
    zh: {
      // 标题
      'app.title': '舞蹈分段练习',
      'app.footer': '分割点会自动保存到浏览器，刷新页面不会丢失',

      // 上传
      'upload.title': '上传舞蹈视频开始练习',
      'upload.formats': '支持 MP4、MOV、WebM 等常见格式',
      'upload.button': '选择视频文件',
      'upload.privacy': '视频仅在浏览器中处理，不会上传到服务器',

      // 播放器
      'player.changeVideo': '更换视频',
      'player.play': '▶ 播放',
      'player.pause': '⏸ 暂停',
      'player.prev': '◀◀ 上一段',
      'player.next': '下一段 ▶▶',
      'player.loop': '循环',
      'player.mirror': '镜像',
      'player.back5': '-5秒',
      'player.forward5': '+5秒',
      'player.stepBack': '⏮ 帧',
      'player.stepForward': '帧 ⏭',
      'player.markNow': '标记此刻',
      'player.fullscreen': '全屏',
      'player.exitFullscreen': '退出全屏',
      'player.autoSplit': '按节拍自动分割',
      'player.cancelAnalyze': '⏹ 取消分析',
      'player.autoSplitTip': '建议在电脑上使用 AI 分析功能',
      'player.analyzing': '⏳ 节拍分析中...',
      'player.loopFinished': '已完成 {n} 次循环',

      // 时间轴
      'timeline.tip': '点击时间轴打点 · 右侧面板可删除',

      // 片段
      'segment.current': '当前片段',
      'segment.name': '片段名称',
      'segment.namePlaceholder': '未选择片段',
      'segment.start': '开始：',
      'segment.end': '结束：',
      'segment.list': '片段列表',
      'segment.count': '{n} 个片段',
      'segment.empty': '在时间轴上点击添加分割点',
      'segment.defaultName': '动作{n}',
      'segment.deleteMarker': '🗑 删除此分割点',

      // 操作
      'action.export': '📤 导出分割数据',
      'action.clear': '🗑️ 清除所有分割点',

      // 对话框
      'confirm.clear': '确定清除所有分割点吗？此操作不可恢复。',
      'confirm.deleteMarker': '删除该分割点？\n该片段将与下一段合并。',
      'confirm.autoAnalyze': '自动分析将清除现有分割点，确定继续吗？',
      'alert.analyzerError': '音频分析模块未加载，请刷新页面重试',
      'alert.noBoundaries': '未检测到动作边界，请确认视频有音频轨道',
      'alert.analysisDone': '分析完成！生成了 {n} 个分割点\n\n可以手动微调分割点位置',
      'alert.analysisFailed': '自动分析失败:\n',
      'analysis.status': '正在分析...',

      // 导出
      'export.filename': '舞蹈分段_{t}.json',
    },

    en: {
      // Title
      'app.title': 'Dance Loop',
      'app.footer': 'Markers are auto-saved in your browser',

      // Upload
      'upload.title': 'Upload a dance video to start',
      'upload.formats': 'Supports MP4, MOV, WebM and more',
      'upload.button': 'Select Video',
      'upload.privacy': 'Videos are processed locally, never uploaded to any server',

      // Player
      'player.changeVideo': 'Change Video',
      'player.play': '▶ Play',
      'player.pause': '⏸ Pause',
      'player.prev': '◀◀ Prev',
      'player.next': 'Next ▶▶',
      'player.loop': 'Loop',
      'player.mirror': 'Mirror',
      'player.back5': '-5s',
      'player.forward5': '+5s',
      'player.stepBack': '⏮ Frame',
      'player.stepForward': 'Frame ⏭',
      'player.markNow': 'Mark Here',
      'player.fullscreen': 'Fullscreen',
      'player.exitFullscreen': 'Exit Fullscreen',
      'player.autoSplit': 'Auto-split by Beat',
      'player.cancelAnalyze': '⏹ Cancel',
      'player.autoSplitTip': 'AI analysis works best on desktop',
      'player.analyzing': '⏳ Analyzing beats...',
      'player.loopFinished': 'Loop done ({n} times)',

      // Timeline
      'timeline.tip': 'Click timeline to add marker · Delete from side panel',

      // Segments
      'segment.current': 'Current Segment',
      'segment.name': 'Segment Name',
      'segment.namePlaceholder': 'No segment selected',
      'segment.start': 'Start: ',
      'segment.end': 'End: ',
      'segment.list': 'Segments',
      'segment.count': '{n} segments',
      'segment.empty': 'Click on timeline to add markers',
      'segment.defaultName': 'Move {n}',
      'segment.deleteMarker': '🗑 Delete this marker',

      // Actions
      'action.export': '📤 Export Data',
      'action.clear': '🗑️ Clear All Markers',

      // Dialogs
      'confirm.clear': 'Clear all markers? This cannot be undone.',
      'confirm.deleteMarker': 'Delete this marker?\nThis segment will merge with the next.',
      'confirm.autoAnalyze': 'This will replace existing markers. Continue?',
      'alert.analyzerError': 'Audio analyzer not loaded. Please refresh.',
      'alert.noBoundaries': 'No beats detected. Make sure the video has audio.',
      'alert.analysisDone': 'Done! Created {n} markers.\n\nYou can fine-tune marker positions manually.',
      'alert.analysisFailed': 'Analysis failed:\n',
      'analysis.status': 'Analyzing...',

      // Export
      'export.filename': 'dance_segments_{t}.json',
    }
  },

  /**
   * 初始化：读取保存的语言偏好，应用翻译
   */
  init() {
    const saved = localStorage.getItem('dance_loop_lang');
    if (saved && this.translations[saved]) {
      this.currentLang = saved;
    }
    this.applyAll();
    this.updateToggleButton();
  },

  /**
   * 获取翻译文本
   */
  t(key, params) {
    const text = this.translations[this.currentLang][key] || key;
    if (!params) return text;
    return Object.entries(params).reduce(
      (str, [k, v]) => str.replace(`{${k}}`, v), text
    );
  },

  /**
   * 切换语言
   */
  toggle() {
    this.currentLang = this.currentLang === 'zh' ? 'en' : 'zh';
    localStorage.setItem('dance_loop_lang', this.currentLang);
    this.applyAll();
    this.updateToggleButton();
  },

  /**
   * 应用所有 data-i18n 翻译到 DOM
   */
  applyAll() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const text = this.t(key);
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = text;
      } else {
        el.textContent = text;
      }
    });
    // 更新页面 title 和 lang
    document.title = this.t('app.title');
    document.documentElement.lang = this.currentLang === 'zh' ? 'zh-CN' : 'en';
  },

  /**
   * 更新切换按钮显示
   */
  updateToggleButton() {
    const btn = document.getElementById('btnLangToggle');
    if (btn) {
      btn.textContent = this.currentLang === 'zh' ? 'EN' : '中文';
    }
  }
};

window.I18n = I18n;
