# Ekipman Takip

Atölye, okul laboratuvarı veya kulüp envanterindeki ekipmanların adını, kategorisini, stok adetlerini ve konumunu kaydetmek için geliştirilmiş bir Node.js uygulaması. Arayüz Türkçedir. Arama alanı mevcut kayıtları filtreler ve üstteki göstergeler stok durumunu özetler.

## Çalıştırma

1. Node.js 22 veya üstünü kurun. Ardından yerel MongoDB sunucusunu başlatın veya bir MongoDB Atlas bağlantısı hazırlayın.
2. Terminali `package.json` dosyasının bulunduğu proje klasöründe açıp `npm ci` çalıştırın.
3. Yerel MongoDB varsayılan adresinde çalışıyorsa doğrudan `npm start` komutunu girin. Atlas veya özel bir adres kullanıyorsanız önce `.env.example` dosyasını aynı klasörde `.env` adıyla kopyalayın ve `MONGODB_URI` değerini düzenleyin.
4. Tarayıcıda [http://127.0.0.1:3000](http://127.0.0.1:3000) adresini açın.

Uygulama yerel bilgisayardan erişim için hazırlanmıştır. MongoDB'de `ekipman_takip` veritabanı ve `ekipmanlar` koleksiyonu ilk kayıtla birlikte oluşur. Özel bağlantı bilgileri için Git tarafından yok sayılan `.env` dosyasını kullanın.

## Örnek deneme

1. **Dijital multimetre** adında bir kayıt oluşturun. Kategoriye **Ölçüm**, adede **3**, konuma **Dolap A / Raf 2** yazın.
2. Kaydın listesindeki **Düzenle** düğmesine basıp stok adedini **5** yapın.
3. Sayfayı yenileyin ve adedin **5** olduğunu kontrol edin.
4. **Sil** düğmesine basıp onaylayın. Kaydın listeden kaldırıldığını kontrol edin.

## API

| HTTP | Adres | İşlem | Başarı kodu |
| --- | --- | --- | --- |
| GET | `/api/ekipmanlar` | Kayıtları listeler | 200 |
| POST | `/api/ekipmanlar` | Kayıt ekler | 201 |
| PUT | `/api/ekipmanlar/:id` | Kayıt günceller | 204 |
| DELETE | `/api/ekipmanlar/:id` | Kayıt siler | 204 |

POST ve PUT istekleri JSON gövdesinde `ad` (2–80 karakter), `kategori` (1–40 karakter), `stok` (0–99.999 arası tam sayı) ve `konum` (1–60 karakter) alanlarını alır. Metin alanları baştaki ve sondaki boşluklardan temizlenir. Geçersiz veri 400, bulunamayan kayıt 404 döndürür.

Sunucu Express ile HTTP isteklerini karşılar. MongoDB'nin Node.js sürücüsü verileri `insertOne`, `find`, `updateOne` ve `deleteOne` metodlarıyla yönetir. HTML, CSS ve tarayıcı JavaScript'i `public` klasöründedir.
