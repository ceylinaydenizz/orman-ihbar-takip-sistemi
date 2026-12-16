
from datetime import datetime
from pathlib import Path

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    computed_field,
    AliasPath
)


class ReportCreate(BaseModel):
    category_id: int = Field(gt=0)
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=10, max_length=2000)
    address: str = Field(min_length=5, max_length=300)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class ReportImageResponse(BaseModel):
    id: int
    image_path: str
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @computed_field
    @property
    def image_url(self) -> str:
        filename = Path(self.image_path).name
        return f"/uploads/{filename}"


class ReportResponse(BaseModel):
    id: int
    user_id: int

    user_name: str | None = Field(
        default=None,
        validation_alias=AliasPath("user", "full_name")
    )

    category_id: int
    title: str
    description: str
    address: str
    latitude: float
    longitude: float
    status: str
    admin_note: str | None = None
    created_at: datetime
    updated_at: datetime

    images: list[ReportImageResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
