import faiss
import pickle
from pathlib import Path
from typing import List, Dict, Any
from sentence_transformers import SentenceTransformer
from pdf_extracter import UniversalPDFExtractor


class Rag:

    def __init__(self, book, model_name, number_of_responds=5):
        self.model_name = model_name
        self.model = SentenceTransformer(model_name)
        self.number_of_responds = number_of_responds
        self.book = book
        self.content = None
        self.embeddings = None
        self.index = None
        self.cache_dir = Path.cwd() / ".cache"
        extract_pdf = UniversalPDFExtractor(self.book)
        print("Extracting data from the pdf...")
        self.content = extract_pdf.extract_data()

    def get_results(self, query, k=5) -> List[Dict[str, Any]]:
        # load the pdf

        embeddings_cache_file = self.cache_dir / "embeddings.pkl"
        if embeddings_cache_file.is_file():
            print("Loading embeddings from cache...")
            with open(embeddings_cache_file, "rb") as f:
                self.embeddings = pickle.load(f)
        else:
            print("Creating new embeddings...")
            self.embeddings = self.model.encode(
                self.content, show_progress_bar=True, normalize_embeddings=True
            )
            self.cache_dir.mkdir(parents=True, exist_ok=True)
            with embeddings_cache_file.open("wb") as f:
                pickle.dump(self.embeddings, f)

        # build or load FAISS index
        faiss_index_file = self.cache_dir / "faiss.index"
        if faiss_index_file.is_file():
            print("Loading FAISS index from cache...")
            self.index = faiss.read_index(str(faiss_index_file))
        else:
            print("Creating new FAISS index...")
            dim = self.embeddings.shape[1]
            self.index = faiss.IndexFlatIP(dim)
            self.index.add(self.embeddings)
            faiss.write_index(self.index, str(faiss_index_file))

        # encode query
        query_embedding = self.model.encode([query], normalize_embeddings=True)

        print("Searching for results in book...")
        distances, indices = self.index.search(query_embedding, k)

        results = [
            {"rank": r + 1, "chunk": self.content[i], "score": float(s)}
            for r, (i, s) in enumerate(zip(indices[0], distances[0]))
        ]
        return results


if __name__ == "__main__":
    model_name = "sentence-transformers/all-MiniLM-L6-v2"
    book = "./source/book.pdf"
    rag = Rag(book, model_name)
    print("Model Loaded...")

    q = "What is the meaning of DeepLeaning"
    print(f"\n🚀 Starting semantic search for query: '{q}'")

    results = rag.get_results(q)

    print("\n--- Search Results ---")
    for res in results:
        print(f"Rank: {res['rank']}, Score: {res['score']:.4f}\nChunk: {res['chunk']}\n---")
