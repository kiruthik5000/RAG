import pickle
import time
from pathlib import Path
from typing import List, Dict, Any
import fitz

# Ensure you have your custom module available
from pdf_extracter import UniversalPDFExtractor

# Modern LangChain Imports
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document


class Rag:
    def __init__(self, book: str, model_name: str, number_of_responds: int = 5):
        self.model_name = model_name
        self.number_of_responds = number_of_responds
        self.book = book
        self.dir = Path.cwd() / ".cache"
        self.cache_dir = self.dir /  "langchain_faiss"

        self.metadata = self._load_metadata()

        print("Loading Embedding Model...")
        self.embeddings = HuggingFaceEmbeddings(
            model_name=self.model_name,
            encode_kwargs={'normalize_embeddings': True}
        )

        # Load or create the index during initialization
        self.vectorstore = self._get_or_create_vectorstore()
    def _load_metadata(self) -> Any:
        metadata_path = self.dir / "metadata.pkl"
        data = {}
        try:
            if metadata_path.is_file():
                with metadata_path.open("rb") as f:
                    data = pickle.load(f)
                return data
            return {}
        except Exception as e:
            print(f"Error in Loading metadata...{e}")
            return {}
    def _get_or_create_vectorstore(self) -> FAISS :
        """Loads the FAISS index from disk if it exists, otherwise creates a new one."""
        if self.cache_dir.exists():
            print("Loading existing LangChain FAISS index from cache...")
            return FAISS.load_local(
                folder_path=str(self.cache_dir),
                embeddings=self.embeddings,
                allow_dangerous_deserialization=True
            )
        else:
            print("Extracting data from the pdf...")
            Path(self.book).mkdir(parents=True, exist_ok=True)
            try:
                extract_pdf = UniversalPDFExtractor(self.book)
                raw_chunks = extract_pdf.extract_data()["all_chunks"]
            except Exception as e:
                print(f"Warning: Cannot Find Files to index: {e}")
                return None

            if not raw_chunks:
                print("Warning: No text chunks extracted from PDFs.")
                return None

            print("Converting raw chunks into LangChain Documents...")
            # FIX: Convert your dicts into Document objects.
            # page_content gets embedded; metadata is stored safely alongside it.
            documents = []
            for chunk in raw_chunks:
                doc = Document(
                    page_content=chunk["text"],  # This string is what the model will embed
                    metadata={
                        "chunk_id": chunk["chunk_id"],
                        "page_number": chunk["page_number"],
                        "line_number": chunk["line_number"],
                        "file_name": chunk["file_name"]
                    }
                )
                documents.append(doc)

            print("Creating new FAISS index (this computes embeddings safely)...")
            # Use from_documents instead of from_texts
            vectorstore = FAISS.from_documents(
                documents=documents,
                embedding=self.embeddings
            )

            print(f"Saving vectorstore locally to {self.cache_dir}...")
            self.cache_dir.parent.mkdir(parents=True, exist_ok=True)
            vectorstore.save_local(str(self.cache_dir))

            return vectorstore
    def get_pdf_from_chunk_id(self, chunk_id: int) -> bytes:
        """
            Extracts the pdf_metadata using chunk_id

            Args:
                chunk_id: Id of the chunk
            Returns:
                PNG image as bytes — ready to send directly to frontend

            Raises:
                FileNotFoundError: If PDF doesn't exist in storage
                KeyError:          If chunk_id is not in metadata
                ValueError:        If page number is out of range
        """
        try:
            if self.metadata is None or not self.metadata:
                self.metadata = self._load_metadata()
        except Exception as e:
            print(f"Failed to Load metadata {e}")

        if not self.metadata or chunk_id not in self.metadata:
            raise KeyError(f"Chunk ID {chunk_id} not found in metadata.")

        metadata = self.metadata[chunk_id]
        return self._get_pdf(metadata["file_name"], metadata["page_number"])

    def _get_pdf(self, pdf_name: str, page_number: int, dpi: int = 150) -> bytes:
        """
            Extracts a single page from a PDF and returns it as PNG image bytes.

            Args:
                pdf_name:    Name of the PDF file in the storage folder (e.g. "paper.pdf")
                page_number: Page to extract (1-indexed)
                dpi:         Render resolution (150 is a good default for web display)

            Returns:
                PNG image as bytes — ready to send directly to frontend

            Raises:
                FileNotFoundError: If PDF doesn't exist in storage
                ValueError:        If page number is out of range
            """
        pdf_path = Path.cwd() / "source" / pdf_name

        if not pdf_path.exists():
            raise FileNotFoundError(f"PDF '{pdf_name}' not found in storage.")
        doc = fitz.open(pdf_path)

        total_pages = len(doc)
        if not (1 <= page_number <= total_pages):
            raise ValueError(
                f"Page {page_number} is out of range. "
                f"'{pdf_name}' has {total_pages} pages."
            )
        page = doc[page_number - 1]

        scale = dpi / 72
        mat = fitz.Matrix(scale, scale)
        pix = page.get_pixmap(matrix=mat, colorspace=fitz.csRGB)

        doc.close()
        return pix.tobytes("png")

    def get_results(self, query: str, k: int = 5) -> List[Dict[str, Any]]:
        if self.vectorstore is None:
            print("Warning: get_results called but vectorstore is not initialized (no PDFs indexed).")
            return []
        start_time = time.time()
        print(f"Searching for results for query: {query}")

        # similarity_search_with_score returns a tuple: (Document, score)
        docs_and_scores = self.vectorstore.similarity_search_with_score(query, k=k)

        results = []
        for rank, (doc, score) in enumerate(docs_and_scores):
            # Reconstruct the exact dictionary format you require
            results.append({
                "rank": rank + 1,
                "score": float(score),
                "chunk_id": doc.metadata.get("chunk_id", "N/A"),
                "text": doc.page_content
            })

        print(f"Retrieval took {time.time() - start_time:.4f} seconds")
        return results

if __name__ == "__main__":
    model_name = "sentence-transformers/all-MiniLM-L6-v2"
    book = "./source"
    rag = Rag(book, model_name)
    print("Model Loaded...")
    #
    # q = "What is the meaning of Distributed compution"
    # print(f"\n🚀 Starting semantic search for query: '{q}'")
    #
    # results = rag.get_results(q)
    #
    # print("\n--- Search Results ---")
    # for res in results:
    #     print(f"Rank: {res['rank']}, Score: {res['score']:.4f}")
    #     print(f"Chunk ID: {res['chunk_id']} (Page: {res['page_number']}, Line: {res['line_number']})")
    #     print(f"Text: {res['text']}\n---")
    print(rag.get_pdf_from_chunk_id(1))
    # print(rag._load_metadata())