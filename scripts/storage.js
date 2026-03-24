/**
 * 本地存储模块
 * 用于保存和加载分割点数据
 */

const Storage = {
  STORAGE_KEY: 'dance_segment_data',
  
  /**
   * 保存分割数据
   * @param {object} data - 要保存的数据
   */
  save(data) {
    try {
      const jsonStr = JSON.stringify(data);
      localStorage.setItem(this.STORAGE_KEY, jsonStr);
      console.log('数据已保存到本地存储');
      return true;
    } catch (error) {
      console.error('保存数据失败:', error);
      return false;
    }
  },
  
  /**
   * 加载分割数据
   * @returns {object|null} 保存的数据或null
   */
  load() {
    try {
      const jsonStr = localStorage.getItem(this.STORAGE_KEY);
      if (!jsonStr) return null;
      
      const data = JSON.parse(jsonStr);
      console.log('从本地存储加载数据成功');
      return data;
    } catch (error) {
      console.error('加载数据失败:', error);
      return null;
    }
  },
  
  /**
   * 清除所有保存的数据
   */
  clear() {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      console.log('本地存储数据已清除');
      return true;
    } catch (error) {
      console.error('清除数据失败:', error);
      return false;
    }
  },
  
  /**
   * 导出数据为JSON文件
   * @param {object} data - 要导出的数据
   * @param {string} filename - 文件名
   */
  exportToFile(data, filename = 'dance_segments.json') {
    try {
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      console.log('数据已导出为文件');
      return true;
    } catch (error) {
      console.error('导出数据失败:', error);
      return false;
    }
  },
  
  /**
   * 从JSON文件导入数据
   * @param {File} file - JSON文件
   * @returns {Promise<object>} 导入的数据
   */
  importFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          console.log('从文件导入数据成功');
          resolve(data);
        } catch (error) {
          console.error('解析文件失败:', error);
          reject(error);
        }
      };
      
      reader.onerror = () => {
        console.error('读取文件失败');
        reject(new Error('读取文件失败'));
      };
      
      reader.readAsText(file);
    });
  }
};

// 导出（全局变量）
window.Storage = Storage;
