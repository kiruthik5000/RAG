import time

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import Response
from pydantic import BaseModel
from model import Rag
from GeminiApi import ExternalApi
import os
import shutil
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()

def clear_cache_directory(cache_path: Path):
    if cache_path.exists() and cache_path.is_dir():
        for item in cache_path.iterdir():
            try:
                if item.is_dir():
                    shutil.rmtree(item)
                else:
                    item.unlink()
            except Exception as e:
                print(f"Error removing {item} from cache: {e}")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


models  = ["sentence-transformers/all-MiniLM-L6-v2"]
# create  obj
model = Rag("./source", models[0])

gemini = ExternalApi()

class QueryInput(BaseModel):
    q: str
    type: str
class PdfInput(BaseModel):
    chunk_id: int

@app.get("/")
def root():
    return {"message": "Model is running"}

@app.post("/get_answer")
def getAnswer(data: QueryInput):
    try:
        print(f"Received query: {data.q}")
        start_time = time.time()
        
        results = model.get_results(data.q)
        retrieval_time = time.time() - start_time
        print(f"Retrieval time: {retrieval_time:.4f}s")
        
        t = time.time()
        gemini_response = gemini.refine_with_gemini(raw_answer=results, question=data.q, type=data.type)
        generation_time = time.time() - t
        print(f"Generation time: {generation_time:.4f}s")
        
        total_time = time.time() - start_time
        print(f"Total response time: {total_time:.4f}s")
        return {"Predicted": gemini_response}
    except Exception as e:
        print(f"Error in get_answer: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/pdf-page")
def get_pdf_page(data: PdfInput):
    try:
        image_bytes = model.get_pdf_from_chunk_id(data.chunk_id)
        return Response(
            content=image_bytes,
            media_type="image/png",
            headers={
                "Cache-Control": "public, max-age=3600",  # cache for 1 hour
            }
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/upload")
async def upload_files(file: UploadFile = File(...)):
    global model
    allowed = ["application/pdf"]

    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="File type not allowed")
    save_path = Path.cwd() / "source" / file.filename
    save_path.parent.mkdir(parents=True, exist_ok=True)

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Clear index cache to force re-extraction of the newly added document
    cache_path = Path.cwd() / ".cache"
    clear_cache_directory(cache_path)

    # Re-initialize the model to build the new vector database
    model = Rag("./source", models[0])

    return  {
        "filename": file.filename,
        "size": f"{os.path.getsize(save_path)} kb",
        "message": "Upload Successful and index updated"
    }


@app.delete("/clear_cache")
def clear_cache():
    global model
    cache_path = Path.cwd() / ".cache"
    clear_cache_directory(cache_path)
    model = Rag("./source", models[0])
    return {"message": "Successfully cleared cache and re-initialized database"}
