const express = require('express');
const path = require('node:path');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', {
  serverSelectionTimeoutMS: 5000
});
const db = client.db(process.env.MONGODB_DB || 'ekipman_takip');
const ekipmanlar = db.collection('ekipmanlar');

function ekipmanVerisi(body) {
  const { ad, kategori, stok, konum } = body || {};
  if (typeof ad !== 'string' || ad.trim().length < 2 || ad.trim().length > 80) {
    return null;
  }
  if (typeof kategori !== 'string' || !kategori.trim() || kategori.trim().length > 40) {
    return null;
  }
  if (!Number.isInteger(stok) || stok < 0 || stok > 99999) {
    return null;
  }
  if (typeof konum !== 'string' || !konum.trim() || konum.trim().length > 60) {
    return null;
  }
  return { ad: ad.trim(), kategori: kategori.trim(), stok, konum: konum.trim() };
}

const gecersizVeri = { hata: 'Ad, kategori ve konumu doldurun. Stok 0–99.999 arasında bir tam sayı olmalı.' };
const bulunamadi = { hata: 'Ekipman bulunamadı.' };

app.param('id', (req, res, next, id) => {
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ hata: 'Geçersiz ekipman kimliği.' });
  }
  req.ekipmanId = new ObjectId(id);
  next();
});

app.get('/api/ekipmanlar', async (req, res) => {
  const liste = await ekipmanlar.find().sort({ createdAt: -1, _id: -1 }).toArray();
  res.json(liste);
});

app.post('/api/ekipmanlar', async (req, res) => {
  const veri = ekipmanVerisi(req.body);
  if (!veri) return res.status(400).json(gecersizVeri);
  const belge = { ...veri, createdAt: new Date() };
  const { insertedId } = await ekipmanlar.insertOne(belge);
  res.status(201).json({ ...belge, _id: insertedId });
});

app.put('/api/ekipmanlar/:id', async (req, res) => {
  const veri = ekipmanVerisi(req.body);
  if (!veri) return res.status(400).json(gecersizVeri);
  const sonuc = await ekipmanlar.updateOne({ _id: req.ekipmanId }, { $set: veri });
  if (!sonuc.matchedCount) return res.status(404).json(bulunamadi);
  res.status(204).end();
});

app.delete('/api/ekipmanlar/:id', async (req, res) => {
  const sonuc = await ekipmanlar.deleteOne({ _id: req.ekipmanId });
  if (!sonuc.deletedCount) return res.status(404).json(bulunamadi);
  res.status(204).end();
});

app.use('/api', (req, res) => res.status(404).json({ hata: 'API adresi bulunamadı.' }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ hata: 'Geçersiz JSON verisi.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ hata: 'Gönderilen veri çok büyük.' });
  console.error('İstek işlenemedi:', err.name);
  res.status(500).json({ hata: 'İşlem tamamlanamadı. MongoDB bağlantısını kontrol edin.' });
});

async function baslat() {
  await client.connect();
  await db.command({ ping: 1 });

  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, '127.0.0.1', () => {
    console.log('Uygulama: http://127.0.0.1:' + server.address().port);
  });
  server.on('error', async (err) => {
    console.error('HTTP sunucusu başlatılamadı:', err.code || err.name);
    await client.close();
    process.exitCode = 1;
  });
  function kapat() {
    server.close(async () => { await client.close(); });
  }
  process.once('SIGINT', kapat);
  process.once('SIGTERM', kapat);
}

baslat().catch(async (err) => {
  console.error('Başlatılamadı. MongoDB bağlantısını ve .env ayarlarını kontrol edin:', err.name);
  await client.close();
  process.exitCode = 1;
});
