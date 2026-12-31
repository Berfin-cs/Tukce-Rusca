# Rusça yolu
`index.html` dosyasını Chrome ya da Edge ile aç, kurulum gerekmez. İnternet olmadan da çalışır (konuşma tanıma hariç).

- `content/`: müfredat. Biçim `build.py` başında açıklı.
- `src/`: `core.js` (kayıt, ses, okunuş, SM-2), `exercises.js` (alıştırma üretimi), `app.js` (ekranlar), `style.css`, `shell.html`
- Değişiklikten sonra: `pip install pymorphy3 pymorphy3-dicts-ru` ve `python3 build.py`. Betik vurgusuz kelimeleri bildirir, isimleri cinsiyetine göre etiketler.
- Yeni üniteyi seviyenin sonuna ekle: kart anahtarları ünite ve sıra numarasına bağlıdır.

Yazı tipleri: PT Sans ve PT Serif (SIL Open Font License).
