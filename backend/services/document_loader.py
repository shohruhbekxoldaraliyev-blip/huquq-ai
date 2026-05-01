from docx import Document
import re
from config import CHUNK_SIZE, CHUNK_OVERLAP


def load_document(path: str) -> list[dict]:
    """DOCX fayldan matnni o'qib, modda va boblar bo'yicha parse qiladi."""
    doc = Document(path)
    paragraphs = [p.text.replace('\n', ' ').strip() for p in doc.paragraphs if p.text.strip()]
    
    chunks = []
    current_bob = ""
    current_bolim = ""
    buffer = []
    buffer_len = 0
    current_modda = ""

    for para in paragraphs:
        # Bo'lim aniqlash
        if re.match(r'^[IVXLC]+\s+BO', para.replace('\n', ' '), re.IGNORECASE) and 'LIM' in para.upper():
            current_bolim = para
        # Bob aniqlash
        elif re.match(r'^\d+[-–]\s*bob\.', para, re.IGNORECASE):
            current_bob = para
        # Modda aniqlash
        elif re.match(r'^\d+[-–]\s*modda\.', para, re.IGNORECASE):
            # Avvalgi bufferni saqlash
            if buffer and buffer_len > 50:
                chunks.append({
                    "text": "\n".join(buffer),
                    "modda": current_modda,
                    "bob": current_bob,
                    "bolim": current_bolim
                })
                buffer = buffer[-CHUNK_OVERLAP//100:]
                buffer_len = sum(len(b) for b in buffer)
            
            current_modda = para
            buffer = [para]
            buffer_len = len(para)
        else:
            buffer.append(para)
            buffer_len += len(para)
            
            # Chunk hajmi limitga yetganda saqlash
            if buffer_len >= CHUNK_SIZE:
                chunks.append({
                    "text": "\n".join(buffer),
                    "modda": current_modda,
                    "bob": current_bob,
                    "bolim": current_bolim
                })
                # Overlap uchun oxirgi bir nechta qatorni saqla
                buffer = buffer[-2:]
                buffer_len = sum(len(b) for b in buffer)
    
    # Qolgan buffer
    if buffer and buffer_len > 50:
        chunks.append({
            "text": "\n".join(buffer),
            "modda": current_modda,
            "bob": current_bob,
            "bolim": current_bolim
        })
    
    return chunks