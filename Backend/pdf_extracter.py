import os.path
import pdfplumber
import nltk
import pickle
import re
from pathlib import Path

class UniversalPDFExtractor:
    """
    Extracts and chunks text from a PDF, automatically handling various
    layouts like single-column, multi-column, etc.
    """

    def __init__(self, pdf_path: str, header_margin: int = 50, footer_margin: int = 50):
        """
        Initializes the extractor.

        Args:
            pdf_path (str): The path to the PDF file.
            header_margin (int): The top margin to crop from each page to remove headers.
            footer_margin (int): The bottom margin to crop from each page to remove footers.
        """
        self.pdf_path = pdf_path
        self.header_margin = header_margin
        self.footer_margin = footer_margin
        self.dir = Path.cwd() / ".cache"
        self.cache_path = self.dir / f"{Path(self.pdf_path).stem}_chunks.pkl"

    import re

    def _clean_text(self, text: str) -> str:
        """Removes excessive whitespace, blank lines, and normalizes spacing."""
        # Remove multiple newlines
        text = re.sub(r'\n+', ' ', text)
        # Remove multiple spaces
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def _extract_full_text(self) -> str:
        """
        Extracts text from all pages of the PDF, respecting reading order.
        Headers and footers are cropped based on the margins set in __init__.
        """
        all_text = []
        print(f"Opening PDF: {self.pdf_path}")
        with pdfplumber.open(self.pdf_path) as pdf:
            print(f"Found {len(pdf.pages)} pages. Extracting text...")
            for i, page in enumerate(pdf.pages):
                # Define the bounding box for cropping
                # (x0, top, x1, bottom)
                # We crop from the top (header_margin) to the bottom minus the footer margin.
                crop_box = (0, self.header_margin, page.width, page.height - self.footer_margin)
                cropped_page = page.crop(bbox=crop_box)

                # extract_text with layout=True intelligently handles columns
                text = cropped_page.extract_text(x_tolerance=2, layout=True)
                if text:
                    all_text.append(text)
            print("Text extraction complete.")
        return "\n".join(all_text)

    def _chunk_text(self, text: str, n: int = 150) -> list[str]:
        """Chunks text into ~n-word blocks based on sentences."""
        try:
            nltk.data.find("tokenizers/punkt")
        except LookupError:
            print("NLTK 'punkt' tokenizer not found. Downloading...")
            nltk.download("punkt")

        sentences = nltk.sent_tokenize(text)

        chunks, current_chunk = [], []
        current_word_count = 0

        for sentence in sentences:
            sentence = self._clean_text(sentence)
            sentence_word_count = len(sentence.split())
            if current_word_count + sentence_word_count > n and current_chunk:
                chunks.append(" ".join(current_chunk).strip())
                current_chunk = []
                current_word_count = 0

            current_chunk.append(sentence)
            current_word_count += sentence_word_count

        if current_chunk:
            chunks.append(" ".join(current_chunk).strip())

        # Save the chunks to a cache file for faster subsequent loading
        try:
            self.dir.mkdir(parents=True, exist_ok=True)
            with open(self.cache_path, "wb") as f:
                pickle.dump(chunks, f)
            print(f"Saved extracted chunks to cache: {self.cache_path}")
        except Exception as e:
            print(f"Error: Could not create cache file. {e}")

        return chunks

    def get_data_from_cache(self) -> list[str]:
        """Loads and returns data from the pickle cache file."""
        print(f"Loading data from cache: {self.cache_path}")
        with open(self.cache_path, 'rb') as f:
            loaded_data = pickle.load(f)
        return loaded_data

    def extract_data(self) -> list[str]:
        """
        Main method to extract data. It checks for a cached version first
        before processing the PDF.
        """
        if self.cache_path.is_file():
            print("Cache file found for this PDF.")
            return self.get_data_from_cache()

        print("Re-extracting data...")
        # Core logic: Extract the full text and then chunk it.
        full_text = self._extract_full_text()
        return self._chunk_text(full_text)


if __name__ == "__main__":
    # The user can now specify a PDF path.
    pdf_file_path = "source/book.pdf"  # Make sure 'book.pdf' is in the same directory

    if not os.path.exists(pdf_file_path):
        print(f"Error: The file '{pdf_file_path}' was not found.")
    else:
        # You can adjust the margins here if your PDF has unusually large headers/footers
        extractor = UniversalPDFExtractor(pdf_file_path, header_margin=60, footer_margin=60)

        data_chunks = extractor.extract_data()

        if data_chunks:
            print("\n--- First Chunk of Extracted Data ---")
            print(data_chunks[0])
            print(f"\nSuccessfully extracted {len(data_chunks)} chunks.")
        else:
            print("\nNo data was extracted. The PDF might be empty or image-based.")