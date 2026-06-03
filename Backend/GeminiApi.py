from openai import OpenAI
from Config import Config
class ExternalApi:
    def __init__(self):
        # Configure Gemini API
        self.config = Config()
        self.client = OpenAI(
                base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
                api_key=self.config.get_api_key()
        )

        self.model = "gemini-3-flash-preview"  # or "gemini-1.5-flash"
        self.context = """Retrieved chunks are ranked by relevance (rank, score, chunk).
        Use top-ranked as primary source, others as support.
        Output: clean, student-ready explanation. No JSON or raw formatting."""

        # Word limits are injected dynamically — no need to hardcode both in the static context
        self.ANSWER_TYPES = {
            "short": "40–60 words",
            "long": "80–150 words",
        }

    def refine_with_gemini(self, raw_answer, question, type="Long"):
        # Prepare readable retrieved chunks
        chunks_text = "\n".join(
            [f"Rank {c['rank']} (score={c['score']:.4f}): {c['text']}" for c in raw_answer]
        )

        # Construct prompt
        word_limit = self.ANSWER_TYPES.get(type.lower(), "80–150 words")

        messages = [
            {
                "role": "user",
                "content": [
                    {
                        # ✅ CACHED: static instructions — sent every call but computed once
                        "type": "text",
                        "text": self.context,
                        "cache_control": {"type": "ephemeral"},
                    },
                    {
                        # ✅ DYNAMIC: changes every call — never cached
                        "type": "text",
                        "text": (
                            f"Question: {question}\n\n"
                            f"Retrieved Chunks:\n{chunks_text}\n\n"
                            f"Answer type: {type} ({word_limit})\n\n"
                            f"Final Answer:"
                        ),
                    },
                ],
            }
        ]
        # Generate content
        completions = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=0.5,
            max_tokens=2000
        )
        # Return clean text
        answer = completions.choices[0].message.content.strip()
        
        # Safely get metadata from the first chunk if available
        metadata = {"chunk_id": "N/A"}
        if raw_answer and len(raw_answer) > 0:
            metadata = {
                "chunk_id": raw_answer[0]["chunk_id"]
            }
            
        return {
            "answer": answer,
            "metadata": metadata
        }


if __name__ == "__main__":
    api = ExternalApi()
    q = "what is AI"
    data = [
        {"rank": 1, "text": "AI refers to Aluminum Index", "score": 0.4232},
        {"rank": 2, "text": "Aluminum index is very heavy among all the metals", "score": 0.2323},
    ]

    print(api.refine_with_gemini(raw_answer=data, question=q, type="short"))
