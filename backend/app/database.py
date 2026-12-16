
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings


# PostgreSQL bağlantısı
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True
)

# Veritabanı oturumları
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Modellerin temel sınıfı
Base = declarative_base()


# API isteklerinde veritabanı oturumu sağlama
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
