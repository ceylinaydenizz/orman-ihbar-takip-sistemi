
import uuid
from pathlib import Path
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.category import Category
from app.models.report import Report, ReportImage
from app.models.user import User
from app.models.user_restriction import UserRestriction
from app.core.dependencies import get_current_user
from app.schemas.report import ReportCreate, ReportResponse
from app.core.config import settings
from datetime import datetime, timezone

router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)


# Kullanıcının aktif kısıtlama durumunu görüntüleme
@router.get("/restriction-status")
def get_restriction_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    restriction = db.query(UserRestriction).filter(
        UserRestriction.user_id == current_user.id,
        UserRestriction.is_active.is_(True),
        UserRestriction.starts_at <= now,
        UserRestriction.ends_at > now
    ).order_by(
        UserRestriction.id.desc()
    ).first()

    if not restriction:
        return {
            "active": False,
            "reason": None,
            "ends_at": None
        }

    return {
        "active": True,
        "reason": restriction.reason,
        "ends_at": restriction.ends_at
    }

# Yeni ihbar oluşturma
@router.post(
    "/",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED
)
def create_report(
    report_data: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    # Kullanıcının aktif geçici kısıtlaması var mı?
    active_restriction = db.query(UserRestriction).filter(
        UserRestriction.user_id == current_user.id,
        UserRestriction.is_active.is_(True),
        UserRestriction.starts_at <= now,
        UserRestriction.ends_at > now
    ).first()

    if active_restriction:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": "Hesabınızın yeni ihbar oluşturma yetkisi geçici olarak kısıtlanmıştır.",
                "reason": active_restriction.reason,
                "ends_at": active_restriction.ends_at.isoformat()
            }
        )

    category = db.query(Category).filter(
        Category.id == report_data.category_id
    ).first()

    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Seçilen atık kategorisi bulunamadı."
        )

    new_report = Report(
        user_id=current_user.id,
        category_id=report_data.category_id,
        title=report_data.title,
        description=report_data.description,
        address=report_data.address,
        latitude=report_data.latitude,
        longitude=report_data.longitude
    )

    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    return new_report


# Kullanıcının kendi ihbarlarını listeleme
@router.get(
    "/my",
    response_model=list[ReportResponse]
)
def get_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reports = db.query(Report).filter(
        Report.user_id == current_user.id
    ).order_by(
        Report.created_at.desc()
    ).all()

    return reports


# İhbar detayını görüntüleme
@router.get(
    "/{report_id}",
    response_model=ReportResponse
)
def get_report_detail(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(Report).filter(
        Report.id == report_id,
        Report.user_id == current_user.id
    ).first()

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="İhbar bulunamadı veya görüntüleme yetkiniz yok."
        )

    return report


# İhbara fotoğraf ekleme
@router.post(
    "/{report_id}/images",
    status_code=status.HTTP_201_CREATED
)
async def upload_report_images(
    report_id: int,
    images: list[UploadFile] = File(
        ...,
        description="Yüklenecek fotoğraflar"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(Report).filter(
        Report.id == report_id,
        Report.user_id == current_user.id
    ).first()

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="İhbar bulunamadı veya fotoğraf ekleme yetkiniz yok."
        )

    allowed_types = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    }

    max_size = settings.max_upload_size_mb * 1024 * 1024

    upload_directory = Path(settings.upload_dir)
    upload_directory.mkdir(parents=True, exist_ok=True)

    saved_paths = []
    saved_images = []

    try:
        for image in images:

            if image.content_type not in allowed_types:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Yalnızca JPG, PNG ve WEBP fotoğrafları yükleyebilirsiniz."
                )

            content = await image.read(max_size + 1)

            if not content:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Boş fotoğraf yüklenemez."
                )

            if len(content) > max_size:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="Fotoğraf boyutu 5 MB sınırını aşamaz."
                )

            is_jpeg = content.startswith(b"\xff\xd8\xff")
            is_png = content.startswith(b"\x89PNG\r\n\x1a\n")
            is_webp = (
                content.startswith(b"RIFF")
                and content[8:12] == b"WEBP"
            )

            valid_image = (
                (image.content_type == "image/jpeg" and is_jpeg)
                or (image.content_type == "image/png" and is_png)
                or (image.content_type == "image/webp" and is_webp)
            )

            if not valid_image:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Dosya içeriği geçerli bir fotoğraf formatıyla eşleşmiyor."
                )

            extension = allowed_types[image.content_type]
            filename = f"{uuid.uuid4().hex}{extension}"

            file_path = upload_directory / filename
            file_path.write_bytes(content)

            saved_paths.append(file_path)

            image_record = ReportImage(
                report_id=report.id,
                image_path=str(file_path)
            )

            db.add(image_record)

            saved_images.append({
                "filename": filename,
                "image_path": str(file_path)
            })

        db.commit()

    except Exception:
        db.rollback()

        for path in saved_paths:
            if path.exists():
                path.unlink()

        raise

    return {
        "message": "Fotoğraflar başarıyla yüklendi.",
        "report_id": report.id,
        "images": saved_images
    }
