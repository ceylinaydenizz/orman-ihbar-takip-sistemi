
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class UserRestriction(Base):
    __tablename__ = "user_restrictions"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    reason = Column(Text, nullable=False)

    starts_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    ends_at = Column(
        DateTime(timezone=True),
        nullable=False
    )

    created_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    lifted_at = Column(DateTime(timezone=True), nullable=True)

    lifted_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    user = relationship(
        "User",
        foreign_keys=[user_id]
    )

    creator = relationship(
        "User",
        foreign_keys=[created_by]
    )

    lifter = relationship(
        "User",
        foreign_keys=[lifted_by]
    )
