# Windows Kurulum Rehberi

## 1. Gerekli programlar
1. Python 3.11 veya üzeri
2. Node.js LTS
3. PostgreSQL (kurulum sırasında bir parola belirleyin)
4. Visual Studio Code

Kurulumlardan sonra VS Code terminalini kapatıp yeniden açın.

Kontrol:
```powershell
python --version
node --version
npm --version
```

## 2. PostgreSQL veritabanı oluşturma
pgAdmin'i açın:
1. Servers altında kurulum sırasında oluşturulan PostgreSQL sunucusuna bağlanın.
2. Databases üzerine sağ tıklayın → Create → Database.
3. Database alanına `orman_ihbar` yazın.
4. Save.

## 3. Backend kurulumu
VS Code terminalinde proje klasörünün içindeki `backend` klasörüne geçin:
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

`.env` dosyasını açıp `DATABASE_URL` satırındaki `KULLANICI`, `SIFRE` ve gerekiyorsa portu kendi PostgreSQL kurulumunuza göre düzenleyin. Parolada `@`, `:` veya `/` gibi özel karakterler varsa URL-encode edilmesi gerekir.

Ardından:
```powershell
uvicorn app.main:app --reload
```

Tarayıcıdan `http://127.0.0.1:8000/docs` adresini açın. API dokümantasyonu görünüyorsa backend çalışıyor demektir.

## 4. Frontend kurulumu
Yeni bir terminal açın:
```powershell
cd frontend
npm install
npm run dev
```
Terminalde verilen yerel adresi (genellikle `http://localhost:5173`) açın.

## 5. Çalıştırma
Backend ve frontend ayrı terminallerde açık kalmalıdır. Önce backend'i, sonra frontend'i başlatabilirsiniz.

## Sorun giderme
- `python` bulunamadı: Python kurulumunda PATH seçeneğini etkinleştirin veya `py` komutunu deneyin.
- `npm` bulunamadı: Node.js LTS kurulumunu kontrol edip terminali yeniden açın.
- PostgreSQL bağlantı hatası: servis durumunu, veritabanı adını, kullanıcıyı, parolayı ve portu kontrol edin.
- PowerShell sanal ortam engeli: yalnızca gerekirse terminal oturumu için `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` komutunu çalıştırın.
