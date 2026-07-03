const express = require('express');
const cors = require('cors');
const compression = require('compression');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = 5000;

// =======================
// ⚡ MIDDLEWARE
// =======================
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(compression());

// =======================
// 📁 STORAGE
// =======================
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// =======================
// ⚡ CACHE (FAST LOAD)
// =======================
const cache = new Map();

function setCache(key, value) {
  cache.set(key, value);
  setTimeout(() => cache.delete(key), 1000 * 60 * 10); // 10 min
}

function getCache(key) {
  return cache.get(key);
}

// =======================
// 💾 SAVE (ASYNC FAST)
// =======================
app.post('/save', (req, res) => {
  const { data } = req.body;

  if (!data) {
    return res.status(400).json({ error: 'No data' });
  }

  const id = crypto.randomBytes(6).toString('hex');
  const filePath = path.join(DATA_DIR, `${id}.json`);

  fs.writeFile(filePath, JSON.stringify(data), (err) => {
    if (err) {
      return res.status(500).json({ error: 'Save failed' });
    }

    setCache(id, data);

    res.json({ success: true, id }); // ✅ frontend me data.id use karna
  });
});

// =======================
// 📥 LOAD (CACHE + ASYNC)
// =======================
app.get('/load/:id', (req, res) => {
  const { id } = req.params;

  const cached = getCache(id);
  if (cached) {
    return res.json(cached);
  }

  const filePath = path.join(DATA_DIR, `${id}.json`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Not found' });
  }

  fs.readFile(filePath, (err, fileData) => {
    if (err) {
      return res.status(500).json({ error: 'Load failed' });
    }

    const data = JSON.parse(fileData);
    setCache(id, data);

    res.json(data);
  });
});

// =======================
// 🖼️ EXPORT IMAGE
// =======================
app.post('/export', (req, res) => {
  const { image } = req.body;

  if (!image) {
    return res.status(400).json({ error: 'No image' });
  }

  const fileName = `img_${Date.now()}.png`;
  const filePath = path.join(DATA_DIR, fileName);

  const base64Data = image.replace(/^data:image\/png;base64,/, '');

  fs.writeFile(filePath, base64Data, 'base64', (err) => {
    if (err) {
      return res.status(500).json({ error: 'Export failed' });
    }

    res.json({
      success: true,
      url: `http://localhost:${PORT}/files/${fileName}`
    });
  });
});

// =======================
// 📂 STATIC FILES
// =======================
app.use('/files', express.static(DATA_DIR));

// =======================
// ❤️ HEALTH
// =======================
app.get('/', (req, res) => {
  res.send('🔥 Backend Fast & Running');
});

// =======================
// 🚀 START
// =======================
app.listen(PORT, () => {
  console.log(`🚀 Server: http://localhost:${PORT}`);
});