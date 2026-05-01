# ─── BOSQICH 1: Frontend'ni build qilish (React + Vite) ───────────────────────
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Avval package.json'larni nusxalash (cache layer uchun)
COPY frontend/package.json frontend/package-lock.json* ./

# Bog'liqliklarni o'rnatish
RUN npm ci --no-audit --no-fund

# Qolgan fayllarni nusxalash va build qilish
COPY frontend/ ./
RUN npm run build
# Natija: /app/frontend/dist/


# ─── BOSQICH 2: Python backend ────────────────────────────────────────────────
FROM python:3.11-slim

# Tizim bog'liqliklari (sentence-transformers va chromadb uchun)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# HF Spaces foydalanuvchisi (root emas, xavfsizlik uchun)
RUN useradd -m -u 1000 user
USER user
ENV PATH="/home/user/.local/bin:${PATH}"
ENV HOME=/home/user

# HuggingFace cache (sentence-transformers modeli shu yerga yuklanadi)
ENV HF_HOME=/home/user/.cache/huggingface
ENV TRANSFORMERS_CACHE=/home/user/.cache/huggingface

WORKDIR /app

# Python bog'liqliklarini o'rnatish (cache layer)
COPY --chown=user:user backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --user -r requirements.txt

# Backend kodini nusxalash
COPY --chown=user:user backend/ ./

# Frontend build natijasini static papkaga ko'chirish
COPY --chown=user:user --from=frontend-builder /app/frontend/dist ./static

# ChromaDB va docs uchun yozish ruxsati
RUN mkdir -p /app/chroma_db && chmod -R 777 /app/chroma_db

# HF Spaces 7860-portni kutadi
EXPOSE 7860

# Sentence-transformers modelini oldindan yuklash (cold start tezligi uchun)
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

# Ishga tushirish
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
