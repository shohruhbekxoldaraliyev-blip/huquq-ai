import chromadb
from chromadb.utils import embedding_functions
from config import CHROMA_PATH, EMBEDDING_MODEL, TOP_K_RESULTS


def get_client():
    return chromadb.PersistentClient(path=CHROMA_PATH)


def get_embedding_fn():
    # Tekin, local sentence-transformers modeli
    return embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name=EMBEDDING_MODEL
    )


def get_or_create_collection(kodeks_key: str):
    client = get_client()
    emb_fn = get_embedding_fn()
    return client.get_or_create_collection(
        name=kodeks_key,
        embedding_function=emb_fn,
        metadata={"hnsw:space": "cosine"}
    )


def index_exists(kodeks_key: str) -> bool:
    try:
        client = get_client()
        collection = client.get_collection(kodeks_key)
        return collection.count() > 0
    except Exception:
        return False


def add_chunks(kodeks_key: str, chunks: list[dict]):
    collection = get_or_create_collection(kodeks_key)

    batch_size = 100
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i:i + batch_size]
        collection.add(
            ids=[f"{kodeks_key}_{i + j}" for j, _ in enumerate(batch)],
            documents=[c["text"] for c in batch],
            metadatas=[{
                "modda": c.get("modda", ""),
                "bob": c.get("bob", ""),
                "bolim": c.get("bolim", ""),
                "kodeks": kodeks_key
            } for c in batch]
        )

    return len(chunks)


def search(kodeks_key: str, query: str, n_results: int = TOP_K_RESULTS) -> list[dict]:
    collection = get_or_create_collection(kodeks_key)

    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count())
    )

    hits = []
    for i, doc in enumerate(results["documents"][0]):
        meta = results["metadatas"][0][i]
        distance = results["distances"][0][i] if results.get("distances") else 0
        hits.append({
            "text": doc,
            "modda": meta.get("modda", ""),
            "bob": meta.get("bob", ""),
            "bolim": meta.get("bolim", ""),
            "score": round(1 - distance, 3)
        })

    return hits