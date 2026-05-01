---
title: Huquq AI
emoji: ⚖️
colorFrom: blue
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
license: mit
short_description: O'zbekiston huquqiy hujjatlari bo'yicha AI konsultant
---

# ⚖️ Huquq AI — O'zbekiston Huquqiy Konsultant

O'zbekiston Respublikasining 4 ta asosiy kodeksi bo'yicha savol-javob beruvchi AI tizim. RAG (Retrieval-Augmented Generation) arxitekturasi asosida ishlaydi: foydalanuvchi savol bersa, tizim avval kodeksdan tegishli moddalarni topib, keyin LLM yordamida o'sha matnga asoslangan javob beradi.

## Texnologiyalar

- **Backend:** FastAPI + Python 3.11
- **LLM:** Llama 3.3 70B (Groq API orqali)
- **Embedding:** `all-MiniLM-L6-v2` (sentence-transformers)
- **Vektor bazasi:** ChromaDB
- **Frontend:** React 19 + Vite

## Qamrovdagi kodekslar

- 💰 Soliq Kodeksi
- 👨‍👩‍👧 Oila Kodeksi
- ⚒️ Mehnat Kodeksi
- 📜 Fuqarolik Kodeksi

## Lokal ishga tushirish

### Backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt

# .env faylini yarating va Groq API kalit qo'shing:
echo "GROQ_API_KEY=gsk_..." > .env
echo "MODEL_NAME=llama-3.3-70b-versatile" >> .env

uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Lokal test paytida `frontend/.env.local` ga quyidagini qo'shing:

```
VITE_API_BASE=http://localhost:8000
```

## Docker orqali

```bash
docker build -t huquq-ai .
docker run -p 7860:7860 -e GROQ_API_KEY=gsk_... huquq-ai
```

## Hugging Face Spaces

Bu loyiha avtomatik HF Spaces'da deploy qilinadi. `GROQ_API_KEY` Space'ning **Settings → Variables and secrets** bo'limida sozlangan.

## Litsenziya

MIT
