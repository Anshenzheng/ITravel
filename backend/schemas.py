from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ── Auth ──────────────────────────────────────────────
class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserOut"


class RegisterIn(BaseModel):
    username: str
    email: str
    password: str


class LoginIn(BaseModel):
    username: str
    password: str


# ── User ──────────────────────────────────────────────
class UserOut(BaseModel):
    id: int
    username: str
    email: str
    bio: Optional[str] = ""
    avatar: Optional[str] = ""
    role: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    bio: Optional[str] = ""
    avatar: Optional[str] = ""


class UserProfile(BaseModel):
    id: int
    username: str
    bio: Optional[str] = ""
    avatar: Optional[str] = ""
    visited_count: int = 0
    wanted_count: int = 0
    cities: List["CityOut"] = []
    notes: List["NoteOut"] = []

    class Config:
        from_attributes = True


# ── City ──────────────────────────────────────────────
class CityIn(BaseModel):
    name: str
    status: str  # visited / wanted


class CityOut(BaseModel):
    id: int
    name: str
    country: str
    latitude: str
    longitude: str
    status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CityRef(BaseModel):
    name: str
    latitude: str
    longitude: str
    country: str


# ── Note ──────────────────────────────────────────────
class NoteIn(BaseModel):
    title: str
    content: str
    city_name: str


class NoteOut(BaseModel):
    id: int
    title: str
    content: str
    city_name: str
    image: Optional[str] = ""
    status: str
    user_id: int
    username: Optional[str] = ""
    user_avatar: Optional[str] = ""
    like_count: int = 0
    comment_count: int = 0
    is_liked: bool = False
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class NoteDetail(NoteOut):
    comments: List["CommentOut"] = []


# ── Comment ──────────────────────────────────────────
class CommentIn(BaseModel):
    content: str


class CommentOut(BaseModel):
    id: int
    content: str
    user_id: int
    username: str
    user_avatar: Optional[str] = ""
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Admin ─────────────────────────────────────────────
class AdminStats(BaseModel):
    pending: int = 0
    approved: int = 0
    rejected: int = 0
    total_users: int = 0


# ── Available city ────────────────────────────────────
class AvailableCity(BaseModel):
    name: str
    latitude: str
    longitude: str
    country: str


# rebuild models for forward refs
UserOut.model_rebuild()
UserProfile.model_rebuild()
CityOut.model_rebuild()
NoteOut.model_rebuild()
NoteDetail.model_rebuild()
CommentOut.model_rebuild()
