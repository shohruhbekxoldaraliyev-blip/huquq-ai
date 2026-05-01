import os
from dotenv import load_dotenv

load_dotenv()

# --- AI Model sozlamalari ---
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
MODEL_NAME = os.getenv("MODEL_NAME", "llama-3.3-70b-versatile")  # production: gpt-4o

# --- Embedding (Groq embedding yo'q, shuning uchun local yechim) ---
EMBEDDING_MODEL = "all-MiniLM-L6-v2"  # sentence-transformers (tekin, local)

DOCUMENTS = {
    "soliq_kodeksi": {
        "path": "documents/soliq_kodeksi.docx",
        "name": "Soliq Kodeksi",
        "emoji": "💰",
        "description": "O'zbekiston Respublikasining Soliq kodeksi",
        "color": "#2563eb"
    },
    "oila_kodeksi": {
        "path": "documents/oila_kodeksi.docx",
        "name": "Oila Kodeksi",
        "emoji": "👨‍👩‍👧",
        "description": "O'zbekiston Respublikasining Oila kodeksi",
        "color": "#16a34a"
    },
    "mehnat_kodeksi": {
        "path": "documents/mehnat_kodeksi.docx",
        "name": "Mehnat Kodeksi",
        "emoji": "⚒️",
        "description": "O'zbekiston Respublikasining Mehnat kodeksi",
        "color": "#dc2626"
    },
    "fuqarolik_kodeksi": {
        "path": "documents/fuqarolik_kodeksi1.docx",
        "name": "Fuqarolik Kodeksi",
        "emoji": "📜",
        "description": "O'zbekiston Respublikasining Fuqarolik kodeksi",
        "color": "#7c3aed"
    }
}

CHUNK_SIZE = 800
CHUNK_OVERLAP = 100
TOP_K_RESULTS = 5
CHROMA_PATH = "./chroma_db"