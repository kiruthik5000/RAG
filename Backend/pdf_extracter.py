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
        self.global_chunk_id = 1

        # default cache dir: current_working_dir/.cache
        if cache_dir:
            self.dir = Path(cache_dir)
        else:
            self.dir = Path.cwd() / ".cache"

    def _get_cache_path(self) -> Path:
        """Returns the cache file path for a given PDF."""
        return self.dir / f"chunks.pkl"

    def _clean_text(self, text: str) -> str:
        """Removes excessive whitespace, blank lines, and normalizes spacing."""
        text = re.sub(r'\n+', ' ', text)
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def _extract_full_text_from_pdf(self, path: Path) -> List[Dict]:
        """Extracts text from PDF with page and line metadata."""
        all_lines = []  # list of {text, page_number, line_number}

        print(f"  Opening PDF: {path}")
        try:
            with pdfplumber.open(path) as pdf:
                print(f"    Found {len(pdf.pages)} pages. Extracting text...")
                global_line_number = 1

                for i, page in enumerate(pdf.pages):
                    crop_box = (0, self.header_margin, page.width, page.height - self.footer_margin)
                    cropped_page = page.crop(bbox=crop_box)
                    text = cropped_page.extract_text(x_tolerance=2, layout=True)

                    if not text:
                        continue

                    for line in text.splitlines():
                        line = line.strip()
                        if line:  # skip blank lines
                            all_lines.append({
                                "text": line,
                                "page_number": i + 1,
                                "line_number": global_line_number,
                                "file_name": path.name
                            })
                            global_line_number += 1
                    global_line_number = 1
                print("    Text extraction complete.")
        except Exception as e:
            print(f"    Error opening/extracting {path}: {e}")

        return all_lines

    def _ensure_nltk_punkt(self):
        try:
            nltk.data.find("tokenizers/punkt")
        except LookupError:
            print("NLTK 'punkt' tokenizer not found. Downloading...")
            nltk.download("punkt")
        try:
            nltk.data.find("tokenizers/punkt_tab")
        except LookupError:
            print("NLTK 'punkt_tab' tokenizer not found. Downloading...")
            nltk.download("punkt_tab")

    def _chunk_text(self, lines: List[Dict], n: int) -> List[Dict]:
        """
        Chunks lines into ~n-word blocks based on sentences.
        Each chunk carries the page and line number of its first word.
        """
        if not lines:
            return []

        self._ensure_nltk_punkt()

        # Flatten lines into sentences while tracking which line each sentence came from
        sentence_meta = []  # list of {sentence, page_number, line_number}

        for line_obj in lines:
            sentences = nltk.sent_tokenize(line_obj["text"])
            for sentence in sentences:
                sentence = self._clean_text(sentence)
                if sentence:
                    sentence_meta.append({
                        "sentence": sentence,
                        "page_number": line_obj["page_number"],
                        "line_number": line_obj["line_number"],
                        "file_name": line_obj["file_name"]
                    })

        # Build chunks
        chunks: List[Dict] = []
        current_sentences: List[str] = []
        current_word_count = 0
        chunk_page = None
        chunk_line = None
        current_file = None
        for meta in sentence_meta:
            sentence = meta["sentence"]
            word_count = len(sentence.split())

            # Set anchor metadata from the first sentence in chunk
            if not current_sentences:
                chunk_page = meta["page_number"]
                chunk_line = meta["line_number"]
                current_file = meta["file_name"]

            if current_word_count + word_count > n and current_sentences:
                chunks.append({
                    "chunk_id": self.global_chunk_id,
                    "text": " ".join(current_sentences).strip(),
                    "page_number": chunk_page,
                    "line_number": chunk_line,
                    "file_name": current_file
                })
                self.global_chunk_id += 1
                current_sentences = []
                current_word_count = 0
                chunk_page = meta["page_number"]
                chunk_line = meta["line_number"]
                current_file = meta["file_name"]

            current_sentences.append(sentence)
            current_word_count += word_count

        # Flush last chunk
        if current_sentences:
            chunks.append({
                "chunk_id": self.global_chunk_id,
                "text": " ".join(current_sentences).strip(),
                "page_number": chunk_page,
                "line_number": chunk_line,
                "file_name": current_file
            })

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

    def get_data_from_cache(self) -> List[Dict]:
        """Load and return chunks for a specific PDF from its cache."""
        cache_path = self._get_cache_path()
        with open(cache_path, 'rb') as f:
            return pickle.load(f)
    def _store_metadata(self, all_chunks: List[Dict]) -> None:
        """ store the metadata in python object"""
        metadata_path = self.dir / "metadata.pkl"

        if metadata_path.is_file():
            print("File already exists..")
            return
        data: Dict = {}
        for c in all_chunks:
            data[c["chunk_id"]] = {
                "page_number": c["page_number"],
                "line_number": c["line_number"],
                "file_name": c["file_name"]
            }
        with metadata_path.open("wb") as f:
            pickle.dump(data, f)

    def extract_data(self, force_reextract: bool = False) -> Dict:
        """
        Main method to extract data from a single PDF or a directory of PDFs.

        Returns a dict with keys:
            - files: mapping filename -> list of chunks
            - all_chunks: flattened list of chunks across files in processed order
        """
        pdf_list = self._get_pdf_list()
        if not pdf_list:
            raise FileNotFoundError("No PDF files found at the given path.")

        self.dir.mkdir(parents=True, exist_ok=True)

        all_chunks: List[Dict] = []
        cache_path = self._get_cache_path()
        chunks = None

        if cache_path.is_file() and not force_reextract:
            print(f"Cache file found for chunks. Retrieving...")
            try:
                chunks = self.get_data_from_cache()
            except Exception as e:
                print("Error Cannot find the cache file for chunks. Attempt to Reextracting..")

        if chunks is None:
            for pdf_path in pdf_list:
                text = self._extract_full_text_from_pdf(pdf_path)
                chunks = self._chunk_text(text, n=self.chunk_size_words)

                all_chunks.extend(chunks)
            try:
                # save the chunks file
                with self._get_cache_path().open("wb") as f:
                    pickle.dump(all_chunks, f)
            except Exception as e:
                print(f"Error in creating chunks.pkl {e}")
        else:
            print("Cache file found retrived from the cache...")
            all_chunks=chunks
        print("Attempting to store metadata...")
        self._store_metadata(all_chunks)
        return {"all_chunks": all_chunks}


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
            print(result["all_chunks"][-1])
        else:
            print("\nNo data was extracted. PDFs might be empty or image-based.")
