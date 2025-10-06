import time

from fastapi import FastAPI
from pydantic import BaseModel
from model import Rag
from GeminiApi import ExternalApi
import os
import shutil
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


models  = ["sentence-transformers/all-MiniLM-L6-v2"]
# create  obj
model = Rag("./source/book.pdf", models[0])

gemini = ExternalApi()

class InputData(BaseModel):
    q: str
    type: str


@app.get("/")
def root():
    return {"message": "Model is running"}

@app.post("/get_answer")
def getAnswer(data: InputData):
    print(data.q)
    results = model.get_results(data.q)
    print(results)
    t = time.time()
    gemini_response = gemini.refine_with_gemini(raw_answer=results, question=data.q, type=data.type)
    print("response time :" ,time.time() - t)
    return {"Predicted": gemini_response}





@app.delete("/clear_cache")
def clear_cache():
    global model
    cache_path = os.path.join(os.getcwd(), ".cache")  # "./.cache"
    if os.path.exists(cache_path):
        if os.path.isdir(cache_path):
            shutil.rmtree(cache_path)   # delete folder
        else:
            os.remove(cache_path)       # delete file
        model = Rag("./source/book.pdf", models[0])
        return {"message": "Successfully cleared cache"}
    else:
        return {"message": "Cache not found"}
