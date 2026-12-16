
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class SuspiciousReportCreate(BaseModel):
    reason: str = Field(min_length=5, max_length=1000)


class SuspiciousReportReview(BaseModel):
    status: Literal["confirmed", "dismissed"]
    admin_note: str | None = Field(default=None, max_length=2000)


class UserRestrictionCreate(BaseModel):
    reason: str = Field(min_length=5, max_length=1000)
    duration_days: int = Field(ge=1, le=30)


class SuspiciousReportResponse(BaseModel):
    id: int
    user_id: int
    report_id: int
    reason: str
    status: str
    admin_note: str | None
    created_at: datetime
    reviewed_at: datetime | None
