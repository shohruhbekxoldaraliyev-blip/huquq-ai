from groq import Groq
from config import GROQ_API_KEY, MODEL_NAME, DOCUMENTS
from services.vector_store import search

client = Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """Siz O'zbekiston Respublikasining huquqiy hujjatlari bo'yicha malakali yuridik konsultantsiz.

Sizga berilgan kontekst asosida foydalanuvchining savollariga aniq va tushunarli javob bering.

Qoidalar:
2. Javobda qaysi modda va bob asosida aytayotganingizni ko'rsating
3. Agar kontekstda javob bo'lmasa, "Bu haqida kodeksda aniq ma'lumot topilmadi" deb ayting
4. Javoblarni oddiy, tushunarli tilda yozing
5. Zarur bo'lsa moddalarni to'liq keltiring
"""


def build_context(hits: list[dict]) -> str:
    parts = []
    for i, hit in enumerate(hits, 1):
        meta_parts = []
        if hit.get("bolim"):
            meta_parts.append(hit["bolim"])
        if hit.get("bob"):
            meta_parts.append(hit["bob"])
        if hit.get("modda"):
            meta_parts.append(hit["modda"])
        meta = " | ".join(meta_parts) if meta_parts else f"Qism {i}"
        parts.append(f"[{meta}]\n{hit['text']}")
    return "\n\n---\n\n".join(parts)


async def chat(kodeks_key: str, question: str, history: list[dict] | None = None) -> dict:
    hits = search(kodeks_key, question)

    if not hits:
        return {
            "answer": "Kechirasiz, bu savolga oid ma'lumot kodeksda topilmadi.",
            "sources": [],
            "kodeks": kodeks_key
        }

    context = build_context(hits)
    kodeks_name = DOCUMENTS[kodeks_key]["name"]

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    if history:
        for msg in history[-6:]:
            messages.append(msg)

    messages.append({
        "role": "user",
        "content": f"Kodeks: {kodeks_name}\n\nKontekst:\n{context}\n\nSavol: {question}"
    })

    response = client.chat.completions.create(
        model=MODEL_NAME,
        messages=messages,
        temperature=0.1,
        max_tokens=1500
    )

    answer = response.choices[0].message.content

    sources = []
    for hit in hits:
        if hit.get("modda") and hit["score"] > 0.3:
            sources.append({
                "modda": hit["modda"],
                "bob": hit["bob"],
                "bolim": hit["bolim"],
                "score": hit["score"],
                "excerpt": hit["text"][:200] + "..." if len(hit["text"]) > 200 else hit["text"]
            })

    return {
        "answer": answer,
        "sources": sources[:3],
        "kodeks": kodeks_key,
        "kodeks_name": kodeks_name
    }