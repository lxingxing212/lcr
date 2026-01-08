/* 树洞前端逻辑 */
const STUDENT_ID = '239210103';
const API_BASE = `/${STUDENT_ID}`;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('页面加载完成，开始初始化...');
    
    // 初始化事件监听
    initEvents();
    
    // 加载留言
    loadMessages();
});

// 初始化所有事件监听
function initEvents() {
    const msgInput = document.getElementById('msgInput');
    const sendBtn = document.getElementById('sendBtn');
    const charCount = document.getElementById('charCount');
    
    if (!msgInput || !sendBtn) {
        console.error('找不到必要的DOM元素');
        return;
    }
    
    // 1. 字数统计
    msgInput.addEventListener('input', function() {
        const len = this.value.length;
        charCount.textContent = `${len}/200`;
        charCount.style.color = len >= 200 ? 'red' : '#888';
    });
    
    // 2. 发送留言
    sendBtn.addEventListener('click', sendMessage);
    
    // 3. 按Enter发送（Shift+Enter换行）
    msgInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// 发送留言
async function sendMessage() {
    const msgInput = document.getElementById('msgInput');
    const nicknameInput = document.getElementById('nicknameInput');
    const sendBtn = document.getElementById('sendBtn');
    
    const content = msgInput.value.trim();
    const nickname = nicknameInput ? nicknameInput.value.trim() : '';
    
    // 验证
    if (!content) {
        alert('请输入留言内容！');
        msgInput.focus();
        return;
    }
    
    if (content.length > 200) {
        alert('留言内容不能超过200字！');
        return;
    }
    
    // 禁用按钮防止重复点击
    sendBtn.disabled = true;
    const originalText = sendBtn.textContent;
    sendBtn.textContent = '发送中...';
    
    try {
        const response = await fetch(`${API_BASE}/api/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                content: content,
                nickname: nickname || '匿名'
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || '发送失败');
        }
        
        console.log('发送成功:', data);
        
        // 清空输入
        msgInput.value = '';
        if (nicknameInput) nicknameInput.value = '';
        document.getElementById('charCount').textContent = '0/200';
        
        // 将新留言添加到列表最前面
        prependMessage(data);
        
        // 显示成功消息
        showMessage('留言发送成功！');
        
    } catch (error) {
        console.error('发送失败:', error);
        alert('发送失败: ' + error.message);
    } finally {
        // 恢复按钮
        sendBtn.disabled = false;
        sendBtn.textContent = originalText;
    }
}

// 加载留言
async function loadMessages() {
    const msgList = document.getElementById('msgList');
    if (!msgList) return;
    
    try {
        const response = await fetch(`${API_BASE}/api/messages`);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error('加载失败');
        }
        
        renderMessages(data);
        
    } catch (error) {
        console.error('加载留言失败:', error);
        msgList.innerHTML = '<li class="message-card">加载留言失败，请刷新页面重试</li>';
    }
}

// 渲染所有留言
function renderMessages(messages) {
    const msgList = document.getElementById('msgList');
    if (!msgList) return;
    
    // 清空列表
    msgList.innerHTML = '';
    
    if (!messages || messages.length === 0) {
        msgList.innerHTML = `
            <li class="message-card">
                <div class="msg-content">还没有留言，快来第一个发言吧！🌱</div>
                <div class="msg-meta">
                    <span class="nickname">树洞小助手</span>
                    <span class="time">${new Date().toLocaleDateString()}</span>
                </div>
            </li>
        `;
        return;
    }
    
    // 直接使用后端返回的数据（已经是按时间倒序）
    messages.forEach(msg => {
        addMessageToList(msg, false);
    });
}

// 将单条留言添加到列表前面
function prependMessage(msg) {
    addMessageToList(msg, true);
}

// 添加单条留言到列表
function addMessageToList(msg, prepend = false) {
    const msgList = document.getElementById('msgList');
    if (!msgList) return;
    
    const li = document.createElement('li');
    li.className = 'message-card';
    li.id = `message-${msg.id}`;
    
    // 安全转义内容
    const content = escapeHtml(msg.content);
    const nickname = escapeHtml(msg.nickname || '匿名');
    
    li.innerHTML = `
        <div class="msg-content">${content}</div>
        <div class="msg-meta">
            <span class="nickname">${nickname}</span>
            <span class="time">${msg.time || '刚刚'}</span>
            <div class="action-buttons">
                <button class="like-btn" onclick="handleLike(${msg.id})" data-id="${msg.id}">
                    <span class="like-icon">👍</span>
                    <span class="like-count" id="like-count-${msg.id}">${msg.likes || 0}</span>
                </button>
                <button class="btn-delete" onclick="handleDelete(${msg.id})">删除</button>
            </div>
        </div>
    `;
    
    if (prepend && msgList.firstChild) {
        msgList.insertBefore(li, msgList.firstChild);
    } else {
        msgList.appendChild(li);
    }
}

// 点赞处理
window.handleLike = async function(messageId) {
    console.log('点赞消息ID:', messageId);
    
    const likeBtn = document.querySelector(`#message-${messageId} .like-btn`);
    const likeCount = document.getElementById(`like-count-${messageId}`);
    
    if (!likeBtn || !likeCount) {
        console.error('找不到点赞按钮或计数');
        return;
    }
    
    // 防止重复点击
    if (likeBtn.disabled) return;
    
    likeBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE}/api/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: messageId })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || '点赞失败');
        }
        
        console.log('点赞成功:', data);
        
        // 更新点赞数显示
        likeCount.textContent = data.likes;
        
        // 添加点赞动画效果
        likeBtn.classList.add('liked');
        setTimeout(() => {
            likeBtn.classList.remove('liked');
        }, 500);
        
    } catch (error) {
        console.error('点赞失败:', error);
        alert('点赞失败: ' + error.message);
    } finally {
        // 恢复按钮状态
        likeBtn.disabled = false;
    }
};

// 删除处理
window.handleDelete = async function(messageId) {
    if (!confirm('确定要删除这条树洞吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/api/messages/${messageId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || '删除失败');
        }
        
        // 从页面中移除留言
        const messageElement = document.getElementById(`message-${messageId}`);
        if (messageElement) {
            messageElement.remove();
        }
        
        showMessage('留言已删除');
        
    } catch (error) {
        console.error('删除失败:', error);
        alert('删除失败: ' + error.message);
    }
};

// 工具函数
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(text) {
    // 创建临时消息提示
    const messageDiv = document.createElement('div');
    messageDiv.textContent = text;
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 12px 20px;
        border-radius: 5px;
        z-index: 1000;
        animation: fadeInOut 3s;
    `;
    
    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translateY(-20px); }
            10% { opacity: 1; transform: translateY(0); }
            90% { opacity: 1; transform: translateY(0); }
            100% { opacity: 0; transform: translateY(-20px); }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(messageDiv);
    
    // 3秒后移除
    setTimeout(() => {
        document.body.removeChild(messageDiv);
        document.head.removeChild(style);
    }, 3000);
}

// 调试函数
window.testAPI = function() {
    console.log('测试API连接...');
    fetch(`${API_BASE}/api/messages`)
        .then(r => r.json())
        .then(d => console.log('API测试成功，留言数:', d.length))
        .catch(e => console.error('API错误:', e));
};

console.log('script.js加载完成');