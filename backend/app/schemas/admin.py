
from typing import Literal

from pydantic import BaseModel, Field


class ReportStatusUpdate(BaseModel):
    status: Literal[
        "new",
        "reviewing",
        "in_progress",
        "resolved",
        "rejected"
    ]

    admin_note: str | None = Field(
        default=None,
        max_length=1000
    )
