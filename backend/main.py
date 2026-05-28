import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base, SessionLocal
from models import User
from auth import hash_password

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="足记 - 旅行足迹记录")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Uploads
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# API Routers
from routers import auth, cities, notes, admin  # noqa: E402

app.include_router(auth.router)
app.include_router(cities.router)
app.include_router(notes.router)
app.include_router(admin.router)


# Seed admin account on first run
@app.on_event("startup")
def seed_admin():
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.username == "admin").first():
            admin_user = User(
                username="admin",
                email="admin@zuji.com",
                hashed_password=hash_password("admin123"),
                role="admin",
                bio="足记管理员",
            )
            db.add(admin_user)
            db.commit()
            print("✓ 管理员账户已创建: admin / admin123")
    finally:
        db.close()


# Serve React frontend
FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "dist")


@app.get("/")
def serve_frontend():
    index = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index):
        return FileResponse(index)
    return {"message": "足记 API 运行中 — 前端尚未构建，请先 cd frontend && npm run build"}


@app.get("/health")
def health():
    return {"status": "ok", "app": "足记"}


# Catch-all for SPA client-side routing (must be last)
@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    if full_path.startswith("api/") or full_path.startswith("uploads/"):
        return
    file_path = os.path.join(FRONTEND_DIR, full_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    index = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index):
        return FileResponse(index)
