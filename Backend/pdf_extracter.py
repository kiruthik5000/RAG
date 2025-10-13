import os
import pdfplumber
import nltk
import pickle
import re
from pathlib import Path
from typing import Dict, List, Union

class UniversalPDFExtractor:
    """
    Extracts and chunks text from a PDF or a directory of PDFs.
    If pdf_path is a directory, all PDFs inside it will be processed and
    stored in a single cache file.

    Cache structure (pickled):
    {
        "files": {
            "file1.pdf": ["chunk1", "chunk2", ...],
            "file2.pdf": [...],
            ...
        },
        "all_chunks": ["chunk_from_file1", "chunk_from_file2", ...]
    }
    """

    def __init__(
        self,
        pdf_path: Union[str, Path],
        header_margin: int = 50,
        footer_margin: int = 50,
        chunk_size_words: int = 80,
        cache_dir: Union[str, Path] = None,
    ):
        self.pdf_path = Path(pdf_path)
        self.header_margin = header_margin
        self.footer_margin = footer_margin
        self.chunk_size_words = chunk_size_words

        # default cache dir: current_working_dir/.cache
        if cache_dir:
            self.dir = Path(cache_dir)
        else:
            self.dir = Path.cwd() / ".cache"

        # cache name depends on path (if dir -> dir name, if file -> file stem)
        name = self.pdf_path.stem if self.pdf_path.is_file() else self.pdf_path.name
        self.cache_path = self.dir / f"{name}_all_pdfs_chunks.pkl"

    def _clean_text(self, text: str) -> str:
        """Removes excessive whitespace, blank lines, and normalizes spacing."""
        text = re.sub(r'\n+', ' ', text)
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def _extract_full_text_from_pdf(self, path: Path) -> str:
        """Extracts text from a single PDF file, respecting reading order."""
        all_text = []
        print(f"  Opening PDF: {path}")
        try:
            with pdfplumber.open(path) as pdf:
                print(f"    Found {len(pdf.pages)} pages. Extracting text...")
                for i, page in enumerate(pdf.pages):
                    crop_box = (0, self.header_margin, page.width, page.height - self.footer_margin)
                    cropped_page = page.crop(bbox=crop_box)
                    # layout=True to handle multi-column where possible
                    text = cropped_page.extract_text(x_tolerance=2, layout=True)
                    if text:
                        all_text.append(text)
                print("    Text extraction complete.")
        except Exception as e:
            print(f"    Error opening/extracting {path}: {e}")
        return "\n".join(all_text)

    def _ensure_nltk_punkt(self):
        try:
            nltk.data.find("tokenizers/punkt")
        except LookupError:
            print("NLTK 'punkt' tokenizer not found. Downloading...")
            nltk.download("punkt")

    def _chunk_text(self, text: str, n: int) -> List[str]:
        """Chunks text into ~n-word blocks based on sentences."""
        if not text:
            return []

        self._ensure_nltk_punkt()
        sentences = nltk.sent_tokenize(text)

        chunks: List[str] = []
        current_chunk: List[str] = []
        current_word_count = 0

        for sentence in sentences:
            sentence = self._clean_text(sentence)
            if not sentence:
                continue
            sentence_word_count = len(sentence.split())
            # If adding this sentence would exceed chunk size and we already have some sentences:
            if current_word_count + sentence_word_count > n and current_chunk:
                chunks.append(" ".join(current_chunk).strip())
                current_chunk = []
                current_word_count = 0

            current_chunk.append(sentence)
            current_word_count += sentence_word_count

        if current_chunk:
            chunks.append(" ".join(current_chunk).strip())

        return chunks

    def _get_pdf_list(self) -> List[Path]:
        """Return a list of PDF file paths to process."""
        if self.pdf_path.is_file():
            return [self.pdf_path]
        if self.pdf_path.is_dir():
            # match case-insensitively for .pdf
            pdfs = sorted([p for p in self.pdf_path.iterdir() if p.is_file() and p.suffix.lower() == ".pdf"])
            return pdfs
        raise FileNotFoundError(f"Path not found: {self.pdf_path}")

    def get_data_from_cache(self) -> Dict:
        """Load and return the cached structure (files + all_chunks)."""
        print(f"Loading data from cache: {self.cache_path}")
        with open(self.cache_path, 'rb') as f:
            loaded = pickle.load(f)
        return loaded

    def extract_data(self, force_reextract: bool = False) -> Dict:
        """
        Main method to extract data from a single PDF or a directory of PDFs.

        Returns a dict with keys:
            - files: mapping filename -> list of chunks
            - all_chunks: flattened list of chunks across files in processed order
        """
        # If cache exists and not forcing re-extract, return cache
        if self.cache_path.is_file() and not force_reextract:
            print("Cache file found for this path.")
            try:
                return self.get_data_from_cache()
            except Exception as e:
                print(f"  Warning: Failed to load cache ({e}). Re-extracting...")

        print("Re-extracting data for all PDFs...")

        pdf_list = self._get_pdf_list()
        if not pdf_list:
            print("No PDF files found at the given path.")
            return {"files": {}, "all_chunks": []}

        files_chunks: Dict[str, List[str]] = {}
        all_chunks: List[str] = []

        for pdf_path in pdf_list:
            text = self._extract_full_text_from_pdf(pdf_path)
            chunks = self._chunk_text(text, n=self.chunk_size_words)
            if not chunks:
                print(f"  Warning: No textual chunks extracted from {pdf_path.name} (maybe image-based).")
            files_chunks[pdf_path.name] = chunks
            all_chunks.extend(chunks)

        # Save the chunks to a cache file for faster subsequent loading
        try:
            self.dir.mkdir(parents=True, exist_ok=True)
            data_to_cache = {"files": files_chunks, "all_chunks": all_chunks}
            with open(self.cache_path, "wb") as f:
                pickle.dump(data_to_cache, f)
            print(f"Saved extracted chunks to cache: {self.cache_path}")
        except Exception as e:
            print(f"Error: Could not create cache file. {e}")

        return {"files": files_chunks, "all_chunks": all_chunks}


if __name__ == "__main__":
    # Example usage:
    # Set pdf_file_path to a directory containing PDFs or a single PDF file.
    pdf_file_path = "./source"  # directory or file path

    if not os.path.exists(pdf_file_path):
        print(f"Error: The path '{pdf_file_path}' was not found.")
    else:
        extractor = UniversalPDFExtractor(pdf_file_path, header_margin=60, footer_margin=60, chunk_size_words=80)
        result = extractor.extract_data()

        total_chunks = len(result.get("all_chunks", []))
        total_files = len(result.get("files", {}))
        print(f"\nProcessed {total_files} PDF files, produced {total_chunks} chunks in total.")

        # print the first chunk (if any)
        if total_chunks:
            print("\n--- First Chunk of Extracted Data ---")
            print(result["all_chunks"][0])
        else:
            print("\nNo data was extracted. PDFs might be empty or image-based.")
