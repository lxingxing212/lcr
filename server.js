const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const port = 3000;
const STUDENT_ID = '239210103';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use(`/${STUDENT_ID}`, express.static(path.join(__dirname)));

// 数据库连接
const db = new sqlite3.Database('treehole.db', (err) => {
    if (err) {
        console.error('数据库连接失败:', err.message);
    } else {
        console.log('已连接到数据库');
        initDatabase();
    }
});

// 初始化数据库
function initDatabase() {
    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        nickname TEXT DEFAULT '匿名',
        time TEXT NOT NULL,
        likes INTEGER DEFAULT 0
    )`, (err) => {
        if (err) {
            console.error('创建表失败:', err.message);
        } else {
            console.log('数据库表已准备就绪');
        }
    });
}

// 创建子路由器
const router = express.Router();

// 1. 首页路由
router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 2. 获取所有留言（按时间倒序）
router.get('/api/messages', (req, res) => {
    const sql = 'SELECT * FROM messages ORDER BY time DESC';
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('获取留言失败:', err);
            return res.status(500).json({ error: '获取留言失败' });
        }
        
        res.json(rows || []);
    });
});

// 3. 提交新留言
router.post('/api/messages', (req, res) => {
    const { content, nickname = '匿名' } = req.body;
    const time = new Date().toLocaleString();
    
    if (!content || content.trim() === '') {
        return res.status(400).json({ error: '内容不能为空' });
    }
    
    const sql = 'INSERT INTO messages (content, nickname, time) VALUES (?, ?, ?)';
    
    db.run(sql, [content.trim(), nickname.trim(), time], function(err) {
        if (err) {
            console.error('提交留言失败:', err);
            return res.status(500).json({ error: '提交留言失败' });
        }
        
        res.json({ 
            success: true, 
            id: this.lastID,
            content: content.trim(),
            nickname: nickname.trim(),
            time: time,
            likes: 0
        });
    });
});

// 4. 点赞功能
router.post('/api/like', (req, res) => {
    const { id } = req.body;
    
    if (!id || isNaN(id)) {
        return res.status(400).json({ error: '无效的消息ID' });
    }
    
    // 先获取当前点赞数
    db.get('SELECT likes FROM messages WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error('查询点赞数失败:', err);
            return res.status(500).json({ error: '查询点赞数失败' });
        }
        
        if (!row) {
            return res.status(404).json({ error: '未找到消息' });
        }
        
        const newLikes = (row.likes || 0) + 1;
        
        // 更新点赞数
        db.run('UPDATE messages SET likes = ? WHERE id = ?', [newLikes, id], function(err) {
            if (err) {
                console.error('更新点赞数失败:', err);
                return res.status(500).json({ error: '更新点赞数失败' });
            }
            
            res.json({ 
                success: true, 
                likes: newLikes,
                id: id
            });
        });
    });
});

// 5. 删除留言
router.delete('/api/messages/:id', (req, res) => {
    const id = req.params.id;
    
    if (!id || isNaN(id)) {
        return res.status(400).json({ error: '无效的消息ID' });
    }
    
    db.run('DELETE FROM messages WHERE id = ?', [id], function(err) {
        if (err) {
            console.error('删除失败:', err);
            return res.status(500).json({ error: '删除失败' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: '未找到消息' });
        }
        
        res.json({ success: true });
    });
});

// 挂载路由
app.use(`/${STUDENT_ID}`, router);

// 根路径重定向
app.get('/', (req, res) => {
    res.redirect(`/${STUDENT_ID}`);
});

// 启动服务器
app.listen(port, () => {
    console.log(`
    树洞服务器已启动！
    本地访问: http://localhost:${port}/${STUDENT_ID}
    网络访问: http://localhost:${port}/${STUDENT_ID}
    `);
});