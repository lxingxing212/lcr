// config.js
const STUDENT_ID = '239210103';
const API_BASE = `/${STUDENT_ID}`;

// 导出供其他文件使用
if (typeof module !== 'undefined' && module.exports) {
    // Node.js环境
    module.exports = { STUDENT_ID, API_BASE };
} else {
    // 浏览器环境
    window.CONFIG = { STUDENT_ID, API_BASE };
}