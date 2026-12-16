# Orman İhbar

Kaçak atık döküm bildirim ve takip sistemi — ders kapsamında geliştirilen prototip.

> Bu uygulama resmî bir kamu kurumu sistemi veya acil müdahale kanalı değildir.

## Teknoloji
- Frontend: React + Vite + JavaScript + Bootstrap + React Router + Axios + Leaflet
- Backend: Python + FastAPI
- Veritabanı: PostgreSQL
- ORM: SQLAlchemy 2
- Migration: Alembic

## Klasörler
- `frontend/`: React kullanıcı arayüzü
- `backend/`: FastAPI uygulaması
- `docs/`: proje dokümantasyonu

## İlk kurulum
Önce PostgreSQL kurulmalı ve `orman_ihbar` adlı boş bir veritabanı oluşturulmalıdır.
Kurulum adımları ve Windows komutları için `docs/SETUP.md` dosyasına bakın.

## Güvenlik notları
- `.env` dosyasını GitHub'a yüklemeyin.
- Gerçek kişisel verilerle test yapmayın.
- Yönetici yetkisi frontend'de değil backend'de kontrol edilmelidir.
