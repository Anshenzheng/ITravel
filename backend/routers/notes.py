import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional

from database import get_db
from models import User, Note, Comment, Like, City
from schemas import NoteIn, NoteOut, NoteDetail, CommentIn, CommentOut
from auth import require_user, get_current_user

router = APIRouter(prefix="/api/notes", tags=["notes"])
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _note_to_out(note: Note, user_id: Optional[int] = None) -> NoteOut:
    like_count = len(note.likes)
    comment_count = len(note.comments)
    is_liked = False
    if user_id:
        is_liked = any(l.user_id == user_id for l in note.likes)
    return NoteOut(
        id=note.id,
        title=note.title,
        content=note.content,
        city_name=note.city_name,
        image=note.image or "",
        status=note.status,
        user_id=note.user_id,
        username=note.user.username,
        user_avatar=note.user.avatar or "",
        like_count=like_count,
        comment_count=comment_count,
        is_liked=is_liked,
        created_at=note.created_at,
    )


@router.post("", response_model=NoteOut)
async def create_note(
    title: str = Form(...),
    content: str = Form(...),
    city_name: str = Form(...),
    image: Optional[UploadFile] = File(None),
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    image_path = ""
    if image and image.filename:
        ext = os.path.splitext(image.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        data = await image.read()
        with open(filepath, "wb") as f:
            f.write(data)
        image_path = f"/api/uploads/{filename}"

    note = Note(
        user_id=current_user.id,
        title=title,
        content=content,
        city_name=city_name,
        image=image_path,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return _note_to_out(note, current_user.id)


@router.get("", response_model=List[NoteOut])
def list_notes(
    city: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Note).filter(Note.status == "approved")
    if city:
        q = q.filter(Note.city_name == city)
    if search:
        q = q.filter(Note.title.contains(search))
    q = q.order_by(Note.created_at.desc())

    return [_note_to_out(n, current_user.id) for n in q.all()]


@router.get("/cities")
def list_note_cities(db: Session = Depends(get_db)):
    rows = (
        db.query(Note.city_name, func.count(Note.id))
        .filter(Note.status == "approved", Note.city_name != "")
        .group_by(Note.city_name)
        .all()
    )
    return [{"name": r[0], "count": r[1]} for r in rows]


@router.get("/my", response_model=List[NoteOut])
def my_notes(
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    notes = (
        db.query(Note)
        .filter(Note.user_id == current_user.id)
        .order_by(Note.created_at.desc())
        .all()
    )
    return [_note_to_out(n, current_user.id) for n in notes]


@router.get("/{note_id}", response_model=NoteDetail)
def get_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")

    base = _note_to_out(note, current_user.id)

    comments = []
    for c in note.comments:
        comments.append(
            CommentOut(
                id=c.id,
                content=c.content,
                user_id=c.user_id,
                username=c.user.username,
                user_avatar=c.user.avatar or "",
                created_at=c.created_at,
            )
        )

    return NoteDetail(**base.model_dump(), comments=comments)


@router.post("/{note_id}/comments", response_model=CommentOut)
def add_comment(
    note_id: int,
    data: CommentIn,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id, Note.status == "approved").first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")

    comment = Comment(user_id=current_user.id, note_id=note_id, content=data.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)

    return CommentOut(
        id=comment.id,
        content=comment.content,
        user_id=comment.user_id,
        username=current_user.username,
        user_avatar=current_user.avatar or "",
        created_at=comment.created_at,
    )


@router.post("/{note_id}/like")
def toggle_like(
    note_id: int,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")

    existing = (
        db.query(Like)
        .filter(Like.user_id == current_user.id, Like.note_id == note_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"liked": False, "count": len(note.likes) - 1}
    else:
        like = Like(user_id=current_user.id, note_id=note_id)
        db.add(like)
        db.commit()
        return {"liked": True, "count": len(note.likes) + 1}


@router.delete("/{note_id}")
def delete_note(
    note_id: int,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")
    db.delete(note)
    db.commit()
    return {"message": "已删除"}
