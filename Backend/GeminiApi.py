from google import genai

class ExternalApi:

    def __init__(self):
        self.model = "gemini-2.5-flash"
        self.context = """The following is a set of retrieved text chunks ranked by relevance with their scores. 
Each chunk contains study material or explanation about Artificial Intelligence concepts such as 
problem-solving agents, types of problems in AI, informed search, CSPs, and symbolic vs sub-symbolic AI. 

Fields include:
- rank (retrieval rank)
- chunk (the actual text retrieved)
- score (confidence score of relevance)

Your task:
- Use the top-ranked chunks as the **primary source**.
- Use the rest as **supporting references**.
- Generate a **clean, structured, and student-ready explanation**.
- Do not include raw JSON or formatting.
- Make sure the final answer is meaningful, coherent, and based on the chunks provided.\n"""
        self.key = "AIzaSyDMf-8fhfcs8_dwY7Y0mzyJ7U9is824-_A"

    def refine_with_gemini(self, raw_answer, question, type="Long"):
        # Convert raw chunks into readable format
        chunks_text = "\n".join(
            [f"Rank {c['rank']} (score={c['score']}): {c['chunk']}" for c in raw_answer]
        )

        # Build prompt
        prompt = f"Question: {question}\n\nRetrieved Chunks:\n{chunks_text}\n\n{self.context}\nAnswer type: {type}\n\nFinal Answer:"

        client = genai.Client(api_key=self.key)
        response = client.models.generate_content(
            model=self.model,
            contents=prompt
        )
        return response.text.strip()


if __name__=="__main__":
    api = ExternalApi()
    q = "what is AI"
    data = [
        {"rank": 1, "chunk": "AI refers to Aluminum Index", "score": 0.4232},
        {"rank": 2, "chunk": "Aluminum index is very heavy among all the metals", "score": 0.2323}
    ]

    print(api.refine_with_gemini(raw_answer=data, question=q, type="short"))
