from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os
from pathlib import Path

from config import DOCUMENTS
from services.document_loader import load_document
from services.vector_store import add_chunks, index_exists
from services.chat_service import chat

app = FastAPI(
    title="Huquqiy Konsultant API",
    description="O'zbekiston Respublikasi normativ-huquqiy hujjatlar bazasi",
    version="1.0.0"
)

# CORS — HF Spaces'da bir xil origin, lekin localhost'dan ham test uchun ochiq
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Startup: avtomatik indekslash ────────────────────────────────────────────
@app.on_event("startup")
async def auto_index():
    """Backend ishga tushganda kodekslarni indekslash (agar hali indekslanmagan bo'lsa)."""
    print("🔍 Indeks holatini tekshirish...")
    for key, info in DOCUMENTS.items():
        if index_exists(key):
            print(f"  ✓ {info['name']} — allaqachon indekslangan")
            continue

        path = info["path"]
        if not os.path.exists(path):
            print(f"  ⚠ {info['name']} — fayl topilmadi: {path}")
            continue

        print(f"  ⏳ {info['name']} — indekslanmoqda...")
        try:
            chunks = load_document(path)
            count = add_chunks(key, chunks)
            print(f"  ✓ {info['name']} — {count} ta chunk indekslandi")
        except Exception as e:
            print(f"  ✗ {info['name']} — xato: {e}")
    print("✅ Indekslash tugadi\n")


# ─── Schemas ─────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    kodeks: str
    question: str
    history: list[dict] | None = None

class IndexRequest(BaseModel):
    kodeks: str | None = None


# ─── API endpoint'lari ───────────────────────────────────────────────────────

@app.get("/api")
def api_root():
    return {"message": "Huquqiy Konsultant API ishlamoqda ✅"}


@app.get("/api/kodekslar")
def get_kodekslar():
    result = []
    for key, info in DOCUMENTS.items():
        result.append({
            "key": key,
            "name": info["name"],
            "emoji": info["emoji"],
            "description": info["description"],
            "color": info["color"],
            "indexed": index_exists(key)
        })
    return result


@app.post("/api/index")
async def index_documents(req: IndexRequest):
    keys = [req.kodeks] if req.kodeks else list(DOCUMENTS.keys())
    results = {}
    for key in keys:
        if key not in DOCUMENTS:
            raise HTTPException(404, f"Kodeks topilmadi: {key}")
        if index_exists(key):
            results[key] = {"status": "already_indexed", "chunks": 0}
            continue
        doc_info = DOCUMENTS[key]
        if not os.path.exists(doc_info["path"]):
            raise HTTPException(404, f"Fayl topilmadi: {doc_info['path']}")
        chunks = load_document(doc_info["path"])
        count = add_chunks(key, chunks)
        results[key] = {"status": "indexed", "chunks": count}
    return {"success": True, "results": results}


@app.post("/api/index/reset")
async def reset_index(req: IndexRequest):
    import chromadb
    from config import CHROMA_PATH
    keys = [req.kodeks] if req.kodeks else list(DOCUMENTS.keys())
    client = chromadb.PersistentClient(path=CHROMA_PATH)
    for key in keys:
        try:
            client.delete_collection(key)
        except Exception:
            pass
    return await index_documents(IndexRequest(kodeks=req.kodeks))


@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    if req.kodeks not in DOCUMENTS:
        raise HTTPException(400, f"Noto'g'ri kodeks: {req.kodeks}")
    if not index_exists(req.kodeks):
        raise HTTPException(400, "Kodeks hali indekslanmagan.")
    if not req.question.strip():
        raise HTTPException(400, "Savol bo'sh bo'lishi mumkin emas")
    return await chat(req.kodeks, req.question, req.history)


@app.get("/api/status")
def status():
    return {
        key: {
            "name": info["name"],
            "indexed": index_exists(key),
            "file_exists": os.path.exists(info["path"])
        }
        for key, info in DOCUMENTS.items()
    }


# ─── Frontend (statik fayllar) ───────────────────────────────────────────────
# Vite build qilgan dist papkasi backend/static ga ko'chiriladi (Dockerfile orqali)
FRONTEND_DIST = Path(__file__).parent / "static"

if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    def serve_index():
        return FileResponse(FRONTEND_DIST / "index.html")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        # API yo'llari yuqorida ushlanadi, qolgan hammasi SPA'ga
        if full_path.startswith("api"):
            raise HTTPException(404, "API endpoint topilmadi")
        file = FRONTEND_DIST / full_path
        if file.exists() and file.is_file():
            return FileResponse(file)
        return FileResponse(FRONTEND_DIST / "index.html")
else:
    @app.get("/")
    def no_frontend():
        return {"warning": "Frontend hali build qilinmagan", "api": "/api"}
