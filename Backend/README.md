# 🚀 SmartRAG: Advanced PDF-to-Knowledge Engine

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=google-gemini&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![Vector DB](https://img.shields.io/badge/FAISS-Local-green?style=for-the-badge)](https://github.com/facebookresearch/faiss)

**SmartRAG** is a high-performance Retrieval-Augmented Generation (RAG) backend designed to transform static PDF documents into dynamic, searchable, and intelligent knowledge bases. It combines precise PDF parsing, semantic vector search, and Google's Gemini LLM to provide context-aware answers with exact source citations.

---

## 🛠️ Key Features

- **📑 Intelligent PDF Extraction**: Extracts text with page-level and line-level metadata, maintaining context for citations.
- **🔍 Semantic Search**: Uses `sentence-transformers` for high-accuracy vector embeddings and `FAISS` for lightning-fast local retrieval.
- **🤖 Gemini Integration**: Refines raw data into student-friendly, structured explanations using `gemini-2.0-flash`.
- **⚡ Performance Optimized**: Includes built-in performance monitoring for retrieval and generation latency.
- **🧹 Automated Cache Management**: Handles vector store persistence and easy cache clearing for fresh document indexing.

---

## 🏗️ System Architecture

```mermaid
graph TD
    A[PDF Source] --> B[Universal PDF Extractor]
    B --> C{Cache Exists?}
    C -- No --> D[Extract Text + Metadata]
    D --> E[Chunking & Vectorization]
    E --> F[FAISS Vector Store]
    C -- Yes --> F
    G[User Query] --> H[FastAPI Endpoint]
    H --> I[FAISS Similarity Search]
    I --> J[Top K Chunks]
    J --> K[Gemini Refinement API]
    K --> L[Structured Answer]
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.10 or higher
- [Google Gemini API Key](https://aistudio.google.com/)

### 2. Installation

Clone the repository and install dependencies:
```bash
git clone <repository-url>
cd SmartRAG/Backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configuration
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_api_key_here
```

### 4. Running the Application
```bash
uvicorn api:app --reload
```
The API will be available at `http://localhost:8000`.

---

## 🔌 API Documentation

### 📝 Get Answer
**Endpoint**: `POST /get_answer`  
**Description**: Retrieve a context-aware answer from the document store.

**Request Body**:
```json
{
  "q": "What is Distributed Shared Memory?",
  "type": "long"
}
```

**Response**:
```json
{
  "Predicted": "Distributed Shared Memory (DSM) is an architectural approach where multiple nodes in a cluster share a single virtual address space..."
}
```

### 🗑️ Clear Cache
**Endpoint**: `DELETE /clear_cache`  
**Description**: Deletes the local vector index and re-indexes the source documents.

---

## 📂 Project Structure

- `api.py`: FastAPI routes and application orchestration.
- `model.py`: Core RAG logic, embedding management, and FAISS operations.
- `pdf_extracter.py`: Advanced PDF parsing and chunking logic.
- `GeminiApi.py`: Integration with Google's Generative AI models.
- `source/`: Directory for input PDF documents.
- `.cache/`: Local storage for vectorized data.

---

## ⚖️ Performance Monitoring
The system logs detailed performance metrics for every query:
- **Retrieval Time**: Time taken to embed query and search FAISS.
- **Generation Time**: Time taken for Gemini to process context.
- **Total Latency**: End-to-end response time.

---

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

---

*Developed with ❤️ by the SmartRAG Team.*
