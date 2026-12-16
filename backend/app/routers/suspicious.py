
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_admin

from app.models.user import User
from app.models.report import Report
from app.models.suspicious_report import SuspiciousReport
from app.models.user_restriction import UserRestriction

from app.schemas.suspicious import (
    SuspiciousReportCreate,
    SuspiciousReportReview,
    UserRestrictionCreate,
)


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin - Kullanıcı İnceleme"]
)


# --------------------------------------------------
# 1. BİLDİRİMİ ŞÜPHELİ OLARAK İŞARETLE
# --------------------------------------------------

@router.post("/reports/{report_id}/suspicious")
def flag_suspicious_report(
    report_id: int,
    data: SuspiciousReportCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    report = db.query(Report).filter(
        Report.id == report_id
    ).first()

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Bildirim bulunamadı."
        )

    if not data.reason.strip() or len(data.reason.strip()) < 5:
        raise HTTPException(
            status_code=422,
            detail="Şüphe açıklaması en az 5 karakter olmalıdır."
        )

    if len(data.reason.strip()) > 1000:
        raise HTTPException(
            status_code=422,
            detail="Şüphe açıklaması en fazla 1000 karakter olabilir."
        )

    # Aynı bildirimin bekleyen incelemesi varsa tekrar oluşturma.
    existing = db.query(SuspiciousReport).filter(
        SuspiciousReport.report_id == report_id,
        SuspiciousReport.status == "pending"
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Bu bildirim zaten inceleme bekliyor."
        )

    # Ana bildirim durumunu şüpheli yap.
    report.status = "suspicious"

    # Ayrı bir inceleme kaydı oluştur.
    item = SuspiciousReport(
        user_id=report.user_id,
        report_id=report.id,
        reason=data.reason.strip(),
        status="pending",
    )

    try:
        db.add(item)
        db.commit()
        db.refresh(item)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Şüpheli bildirim kaydı oluşturulamadı."
        )

    return {
        "message": "Bildirim şüpheli olarak incelemeye alındı.",
        "id": item.id,
        "report_id": report.id,
        "report_status": report.status,
        "status": item.status,
    }


# --------------------------------------------------
# 2. ŞÜPHELİ BİLDİRİMLERİ LİSTELE
# --------------------------------------------------

@router.get("/suspicious-reports")
def list_suspicious_reports(
    status: str = Query(default="pending"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    if status not in [
        "pending",
        "confirmed",
        "dismissed",
        "all"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Geçersiz durum."
        )

    query = db.query(SuspiciousReport)

    if status != "all":
        query = query.filter(
            SuspiciousReport.status == status
        )

    items = query.order_by(
        SuspiciousReport.created_at.desc()
    ).all()

    return [
        {
            "id": item.id,
            "user_id": item.user_id,
            "report_id": item.report_id,
            "reason": item.reason,
            "status": item.status,
            "admin_note": item.admin_note,
            "created_at": item.created_at,
            "reviewed_at": item.reviewed_at,
        }
        for item in items
    ]


# --------------------------------------------------
# 3. ŞÜPHELİ BİLDİRİMİ İNCELE
# --------------------------------------------------

@router.patch("/suspicious-reports/{item_id}/review")
def review_suspicious_report(
    item_id: int,
    data: SuspiciousReportReview,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    item = db.query(SuspiciousReport).filter(
        SuspiciousReport.id == item_id
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="İnceleme kaydı bulunamadı."
        )

    if item.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="Bu kayıt daha önce incelenmiş."
        )

    report = db.query(Report).filter(
        Report.id == item.report_id
    ).first()

    if not report:
        raise HTTPException(
            status_code=404,
            detail="İlişkili bildirim bulunamadı."
        )

    # İnceleme sonucunu kaydet.
    item.status = data.status
    item.admin_note = data.admin_note
    item.reviewed_by = admin.id
    item.reviewed_at = datetime.now(timezone.utc)

    # Şüphe geçersiz bulunursa ana bildirimi
    # yeniden normal inceleme durumuna döndür.
    if data.status == "dismissed":
        report.status = "reviewing"

    # confirmed olduğunda ana bildirim suspicious kalır.
    # Hesap kısıtlaması burada otomatik uygulanmaz.

    try:
        db.commit()
        db.refresh(item)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="İnceleme sonucu kaydedilemedi."
        )

    return {
        "message": (
            "Şüpheli bildirim onaylandı."
            if item.status == "confirmed"
            else "Şüpheli bildirim incelemesi reddedildi."
        ),
        "status": item.status,
        "report_status": report.status,
    }


# --------------------------------------------------
# 4. KULLANICIYA GEÇİCİ KISITLAMA UYGULA
# --------------------------------------------------

@router.post("/users/{user_id}/restrictions")
def create_user_restriction(
    user_id: int,
    data: UserRestrictionCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Kullanıcı bulunamadı."
        )

    if user.role == "admin":
        raise HTTPException(
            status_code=400,
            detail="Yönetici hesabına bu işlem uygulanamaz."
        )

    # Kullanıcının onaylanmış en az bir şüpheli
    # inceleme kaydı bulunmalıdır.
    confirmed_case = db.query(SuspiciousReport).filter(
        SuspiciousReport.user_id == user_id,
        SuspiciousReport.status == "confirmed"
    ).first()

    if not confirmed_case:
        raise HTTPException(
            status_code=403,
            detail="Kullanıcıya kısıtlama uygulamak için önce şüpheli bildirimin onaylanması gerekir."
        )

    if not data.reason.strip() or len(data.reason.strip()) < 5:
        raise HTTPException(
            status_code=422,
            detail="Kısıtlama gerekçesi en az 5 karakter olmalıdır."
        )

    now = datetime.now(timezone.utc)

    # Kullanıcının aktif kısıtlamasını kontrol et.
    active = db.query(UserRestriction).filter(
        UserRestriction.user_id == user_id,
        UserRestriction.is_active.is_(True),
        UserRestriction.ends_at > now,
    ).first()

    if active:
        raise HTTPException(
            status_code=409,
            detail="Kullanıcının zaten aktif bir kısıtlaması var."
        )

    restriction = UserRestriction(
        user_id=user_id,
        reason=data.reason.strip(),
        starts_at=now,
        ends_at=now + timedelta(days=data.duration_days),
        created_by=admin.id,
        is_active=True,
    )

    try:
        db.add(restriction)
        db.commit()
        db.refresh(restriction)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Kullanıcı kısıtlaması oluşturulamadı."
        )

    return {
        "message": "Geçici kısıtlama uygulandı.",
        "restriction_id": restriction.id,
        "ends_at": restriction.ends_at,
    }


# --------------------------------------------------
# 5. KULLANICI KISITLAMASINI KALDIR
# --------------------------------------------------

@router.patch("/restrictions/{restriction_id}/lift")
def lift_user_restriction(
    restriction_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    restriction = db.query(UserRestriction).filter(
        UserRestriction.id == restriction_id
    ).first()

    if not restriction:
        raise HTTPException(
            status_code=404,
            detail="Kısıtlama bulunamadı."
        )

    if not restriction.is_active:
        raise HTTPException(
            status_code=409,
            detail="Kısıtlama zaten kaldırılmış."
        )

    restriction.is_active = False
    restriction.lifted_at = datetime.now(timezone.utc)
    restriction.lifted_by = admin.id

    db.commit()

    return {
        "message": "Kullanıcı kısıtlaması kaldırıldı."
    }


# --------------------------------------------------
# 6. TÜM KISITLAMALARI LİSTELE
# --------------------------------------------------

@router.get("/restrictions")
def list_user_restrictions(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    now = datetime.now(timezone.utc)

    restrictions = db.query(UserRestriction).order_by(
        UserRestriction.id.desc()
    ).all()

    return [
        {
            "id": item.id,
            "user_id": item.user_id,
            "user_name": (
                item.user.full_name
                if item.user
                else "Bilinmiyor"
            ),
            "reason": item.reason,
            "starts_at": item.starts_at,
            "ends_at": item.ends_at,
            "is_active": (
                item.is_active
                and item.starts_at <= now
                and item.ends_at > now
            ),
            "created_by": item.created_by,
            "lifted_at": item.lifted_at,
        }
        for item in restrictions
    ]
