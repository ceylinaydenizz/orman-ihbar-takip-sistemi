
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.report import Report
from app.models.user import User
from app.models.suspicious_report import SuspiciousReport
from app.core.dependencies import get_current_admin
from app.schemas.report import ReportResponse
from app.schemas.admin import ReportStatusUpdate


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


# --------------------------------------------------
# TÜM İHBARLARI LİSTELEME VE DURUMA GÖRE FİLTRELEME
# --------------------------------------------------

@router.get(
    "/reports",
    response_model=list[ReportResponse]
)
def get_all_reports(
    report_status: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    query = db.query(Report).options(
        joinedload(Report.user),
        joinedload(Report.images)
    )

    if report_status:
        allowed_statuses = [
            "new",
            "reviewing",
            "in_progress",
            "resolved",
            "rejected",
            "suspicious"
        ]

        if report_status not in allowed_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Geçersiz ihbar durumu."
            )

        query = query.filter(
            Report.status == report_status
        )

    return query.order_by(
        Report.created_at.desc()
    ).all()


# --------------------------------------------------
# NORMAL İHBAR DURUMUNU VE YÖNETİCİ NOTUNU GÜNCELLE
# --------------------------------------------------

@router.patch(
    "/reports/{report_id}/status",
    response_model=ReportResponse
)
def update_report_status(
    report_id: int,
    status_data: ReportStatusUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    report = db.query(Report).options(
        joinedload(Report.user),
        joinedload(Report.images)
    ).filter(
        Report.id == report_id
    ).first()

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="İhbar bulunamadı."
        )

    if status_data.status == "suspicious":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Şüpheli bildirim işlemi için özel inceleme endpoint'ini kullanın."
        )

    report.status = status_data.status
    report.admin_note = status_data.admin_note

    try:
        db.commit()
        db.refresh(report)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bildirim güncellenemedi."
        )

    return report


# --------------------------------------------------
# İHBARI SİL (SADECE ADMIN)
# --------------------------------------------------

@router.delete("/reports/{report_id}")
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    report = db.query(Report).filter(
        Report.id == report_id
    ).first()

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Silinecek ihbar bulunamadı."
        )

    try:
        # Önce ihbara bağlı şüpheli inceleme kayıtlarını sil.
        db.query(SuspiciousReport).filter(
            SuspiciousReport.report_id == report_id
        ).delete(synchronize_session=False)

        # İhbarı sil.
        # Report modelindeki cascade ayarı fotoğraf kayıtlarını da siler.
        db.delete(report)

        db.commit()

        return {
            "message": "İhbar ve ilişkili kayıtları başarıyla silindi.",
            "report_id": report_id
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="İhbar silinirken bir hata oluştu."
        )
