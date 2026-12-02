const form = document.querySelector('#ekipman-formu');
const ara = document.querySelector('#ara');
const liste = document.querySelector('#liste');
const bos = document.querySelector('#bos');
const tablo = document.querySelector('#tablo');
const mesaj = document.querySelector('#mesaj');
const formBasligi = document.querySelector('#form-basligi');
const kaydet = document.querySelector('#kaydet');
const vazgec = document.querySelector('#vazgec');
const alanlar = ['ad', 'kategori', 'stok', 'konum'];
const sayi = new Intl.NumberFormat('tr-TR');
let ekipmanlar = [];
let duzenlenenId = null;
let bekliyor = false;
let listeAlindi = false;

async function istek(yol = '', method = 'GET', veri) {
  const cevap = await fetch('/api/ekipmanlar' + yol, {
    method,
    headers: veri ? { 'Content-Type': 'application/json' } : undefined,
    body: veri ? JSON.stringify(veri) : undefined
  });
  if (cevap.status === 204) return;
  const sonuc = await cevap.json();
  if (!cevap.ok) throw new Error(sonuc.hata || 'İşlem tamamlanamadı.');
  return sonuc;
}

function bildir(metin, hata = false) {
  mesaj.textContent = metin;
  mesaj.classList.toggle('error', hata);
  mesaj.hidden = false;
}

function formDuzeniniAyarla(ekipman) {
  form.reset();
  duzenlenenId = ekipman?._id || null;
  formBasligi.textContent = ekipman ? 'Ekipman düzenle' : 'Yeni ekipman';
  kaydet.textContent = ekipman ? 'Değişiklikleri kaydet' : 'Ekipman ekle';
  vazgec.hidden = !ekipman;
  if (ekipman) {
    for (const alan of alanlar) form.elements[alan].value = ekipman[alan];
    form.elements.ad.focus();
  }
}

function islemButonu(ad, stil, ekipman, calistir) {
  const buton = document.createElement('button');
  buton.type = 'button';
  buton.className = stil;
  buton.textContent = ad;
  buton.disabled = bekliyor;
  buton.setAttribute('aria-label', ekipman.ad + ' — ' + ad);
  buton.addEventListener('click', calistir);
  return buton;
}

function goster() {
  const aranan = ara.value.trim().toLocaleLowerCase('tr-TR');
  const eslesenler = ekipmanlar.filter((ekipman) =>
    [ekipman.ad, ekipman.kategori, ekipman.konum].some((metin) =>
      metin.toLocaleLowerCase('tr-TR').includes(aranan)
    )
  );
  liste.replaceChildren();
  for (const ekipman of eslesenler) {
    const satir = liste.insertRow();
    for (const deger of [ekipman.ad, ekipman.kategori, ekipman.konum, sayi.format(ekipman.stok)]) {
      satir.insertCell().textContent = deger;
    }
    if (ekipman.stok === 0) satir.cells[3].classList.add('out');
    const islemler = document.createElement('div');
    islemler.className = 'actions';
    islemler.append(
      islemButonu('Düzenle', 'secondary', ekipman, () => formDuzeniniAyarla(ekipman)),
      islemButonu('Sil', 'danger', ekipman, () => sil(ekipman))
    );
    satir.insertCell().append(islemler);
  }
  tablo.hidden = eslesenler.length === 0;
  bos.hidden = !tablo.hidden;
  if (!listeAlindi) {
    bos.textContent = bekliyor ? 'Kayıtlar yükleniyor…' : 'Kayıtlar yüklenemedi.';
    return;
  }
  bos.textContent = ekipmanlar.length ? 'Aramana uyan ekipman yok.' : 'Henüz ekipman eklenmedi.';
  document.querySelector('#kayit-sayisi').textContent = sayi.format(ekipmanlar.length);
  document.querySelector('#toplam-stok').textContent = sayi.format(
    ekipmanlar.reduce((toplam, ekipman) => toplam + ekipman.stok, 0)
  );
  document.querySelector('#tukenen').textContent = sayi.format(
    ekipmanlar.filter((ekipman) => ekipman.stok === 0).length
  );
}

async function listeyiYukle() {
  ekipmanlar = await istek();
  listeAlindi = true;
}

async function islemYap(calis, basari) {
  if (bekliyor) return;
  bekliyor = true;
  for (const kontrol of form.elements) kontrol.disabled = true;
  goster();
  try {
    await calis();
    if (basari) bildir(basari);
  } catch (hata) {
    bildir(hata instanceof TypeError ? 'Sunucuya ulaşılamadı.' : hata.message, true);
  } finally {
    bekliyor = false;
    for (const kontrol of form.elements) kontrol.disabled = false;
    goster();
  }
}

form.addEventListener('submit', (olay) => {
  olay.preventDefault();
  const veri = Object.fromEntries(new FormData(form));
  veri.stok = Number(veri.stok);
  const id = duzenlenenId;
  islemYap(async () => {
    if (id) {
      await istek('/' + id, 'PUT', veri);
      ekipmanlar = ekipmanlar.map((ekipman) =>
        ekipman._id === id ? { ...ekipman, ...veri } : ekipman
      );
    } else {
      ekipmanlar.unshift(await istek('', 'POST', veri));
    }
    listeAlindi = true;
    formDuzeniniAyarla();
  }, id ? 'Ekipman güncellendi.' : 'Ekipman eklendi.');
});

function sil(ekipman) {
  if (!window.confirm(ekipman.ad + ' kaydı silinsin mi?')) return;
  islemYap(async () => {
    await istek('/' + ekipman._id, 'DELETE');
    ekipmanlar = ekipmanlar.filter((kayit) => kayit._id !== ekipman._id);
    if (duzenlenenId === ekipman._id) formDuzeniniAyarla();
  }, 'Ekipman silindi.');
}

ara.addEventListener('input', goster);
vazgec.addEventListener('click', () => formDuzeniniAyarla());
islemYap(listeyiYukle);
