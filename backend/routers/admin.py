from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Note, Comment, Like
from schemas import NoteOut, AdminStats
from auth import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _note_to_out(note: Note) -> NoteOut:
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
        like_count=len(note.likes),
        comment_count=len(note.comments),
        is_liked=False,
        created_at=note.created_at,
    )


@router.get("/stats", response_model=AdminStats)
def stats(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return AdminStats(
        pending=db.query(Note).filter(Note.status == "pending").count(),
        approved=db.query(Note).filter(Note.status == "approved").count(),
        rejected=db.query(Note).filter(Note.status == "rejected").count(),
        total_users=db.query(User).filter(User.role == "user").count(),
    )


@router.get("/notes/pending", response_model=List[NoteOut])
def pending_notes(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notes = db.query(Note).filter(Note.status == "pending").order_by(Note.created_at.desc()).all()
    return [_note_to_out(n) for n in notes]


@router.get("/notes/approved", response_model=List[NoteOut])
def approved_notes(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notes = db.query(Note).filter(Note.status == "approved").order_by(Note.created_at.desc()).all()
    return [_note_to_out(n) for n in notes]


@router.get("/notes/rejected", response_model=List[NoteOut])
def rejected_notes(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notes = db.query(Note).filter(Note.status == "rejected").order_by(Note.created_at.desc()).all()
    return [_note_to_out(n) for n in notes]


@router.post("/notes/{note_id}/approve", response_model=NoteOut)
def approve_note(
    note_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")
    note.status = "approved"
    db.commit()
    db.refresh(note)
    return _note_to_out(note)


@router.post("/notes/{note_id}/reject", response_model=NoteOut)
def reject_note(
    note_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")
    note.status = "rejected"
    db.commit()
    db.refresh(note)
    return _note_to_out(note)


@router.delete("/notes/{note_id}")
def delete_note(
    note_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="游记不存在")
    db.delete(note)
    db.commit()
    return {"message": "已删除"}
