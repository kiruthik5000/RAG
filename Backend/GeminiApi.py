import google.generativeai as genai

class ExternalApi:
    def __init__(self):
        # Configure Gemini API
        self.model = "gemini-2.0-flash-exp"  # or "gemini-1.5-flash"
        self.context = """The following is a set of retrieved text chunks ranked by relevance with their scores. 
Each chunk contains study material or explanation about Artificial Intelligence concepts such as 
problem-solving agents, types of problems in AI, informed search, CSPs, and symbolic vs sub-symbolic AI. 
the constrants are is short 
    - the answer must be 20 - 40 words
the type is long
    - the answer must be 80 - 100 words
    
Fields include:
- rank (retrieval rank)
- chunk (the actual text retrieved)
- score (confidence score of relevance)

Your task:
- Use the top-ranked chunks as the **primary source**.
- Use the rest as **supporting references**.
- Generate a **clean, structured, and student-ready explanation**.
- Do not include raw JSON or formatting.
- Make sure the final answer is meaningful, coherent, and based on the chunks provided.
"""
        self.key = "AIzaSyDMf-8fhfcs8_dwY7Y0mzyJ7U9is824-_A"  # ⚠️ keep this secret
        genai.configure(api_key=self.key)

    def refine_with_gemini(self, raw_answer, question, type="Long"):
        # Prepare readable retrieved chunks
        chunks_text = "\n".join(
            [f"Rank {c['rank']} (score={c['score']}): {c['chunk']}" for c in raw_answer]
        )

        # Construct prompt
        prompt = f"""
Question: {question}

Retrieved Chunks:
{chunks_text}

{self.context}

Answer type: {type}

Final Answer:
"""

        # Create model instance
        model = genai.GenerativeModel(self.model)

        # Generate content
        response = model.generate_content(prompt)

        # Return clean text
        return response.text.strip()


if __name__ == "__main__":
    api = ExternalApi()
    q = "what is AI"
    data = [
        {"rank": 1, "chunk": "AI refers to Aluminum Index", "score": 0.4232},
        {"rank": 2, "chunk": "Aluminum index is very heavy among all the metals", "score": 0.2323},
    ]

    print(api.refine_with_gemini(raw_answer=data, question=q, type="short"))
