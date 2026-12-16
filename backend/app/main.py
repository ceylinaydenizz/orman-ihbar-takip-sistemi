
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database import Base, engine, SessionLocal
from app.models import User, Category, Report, ReportImage
from app.routers import auth, categories, reports, admin, suspicious


# Fotoğrafların saklandığı klasör
UPLOAD_DIRECTORY = Path(settings.upload_dir).resolve()
UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Veritabanı tablolarını oluştur
    Base.metadata.create_all(bind=engine)

    # Varsayılan atık kategorilerini ekle
    with SessionLocal() as db:
        default_categories = [
            {
                "name": "Evsel atık",
                "description": "Evlerden kaynaklanan atıklar."
            },
            {
                "name": "İnşaat atığı",
                "description": "İnşaat ve tadilat kaynaklı atıklar."
            },
            {
                "name": "Plastik/ambalaj atığı",
                "description": "Plastik ve ambalaj atıkları."
            },
            {
                "name": "Hacimli atık",
                "description": "Mobilya ve büyük boyutlu atıklar."
            },
            {
                "name": "Diğer",
                "description": "Diğer atık türleri."
            }
        ]

        for category_data in default_categories:
            existing = db.query(Category).filter(
                Category.name == category_data["name"]
            ).first()

            if not existing:
                db.add(Category(**category_data))

        db.commit()

    yield


app = FastAPI(
    title=settings.app_name,
    description="Orman İhbar Sistemi API",
    version="1.0.0",
    lifespan=lifespan
)

app.openapi_version = "3.0.3"


# Frontend bağlantısı için CORS ayarları
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Yüklenen fotoğrafları tarayıcıya sun
app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIRECTORY)),
    name="uploads"
)


# API yönlendiricileri
app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(categories.router, prefix=settings.api_v1_prefix)
app.include_router(reports.router, prefix=settings.api_v1_prefix)
app.include_router(admin.router, prefix=settings.api_v1_prefix)
app.include_router(suspicious.router)


@app.get("/")
def home():
    return {
        "message": "Orman İhbar API çalışıyor!",
        "status": "active"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected"
    }


# Swagger dosya yükleme alanını düzeltme
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
        openapi_version="3.0.3"
    )

    schemas = openapi_schema.get(
        "components", {}
    ).get("schemas", {})

    for schema in schemas.values():
        properties = schema.get("properties", {})

        for property_data in properties.values():
            if property_data.get("type") == "array":
                items = property_data.get("items", {})

                if items.get("contentMediaType") == "application/octet-stream":
                    items.pop("contentMediaType", None)
                    items["format"] = "binary"

    app.openapi_schema = openapi_schema

    return app.openapi_schema


app.openapi = custom_openapi
