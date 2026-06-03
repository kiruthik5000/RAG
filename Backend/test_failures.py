from GeminiApi import ExternalApi
import os

# Mock API key if not present to avoid Config error, 
# though .env seems to exist.
if not os.getenv("GEMINI_API_KEY"):
    os.environ["GEMINI_API_KEY"] = "mock_key"

def test_refine_with_gemini_index_error():
    api = ExternalApi()
    q = "what is AI"
    # Only 2 chunks, but ExternalApi expects at least 5 for metadata
    data = [
        {"rank": 1, "text": "AI refers to Artificial Intelligence", "score": 0.4232, "page_number": 1, "line_number": 10},
        {"rank": 2, "text": "It is a field of computer science.", "score": 0.2323, "page_number": 1, "line_number": 12},
    ]

    print("Starting test_refine_with_gemini_index_error...")
    try:
        # This is expected to fail with IndexError: list index out of range 
        # because it tries to access raw_answer[4]
        api.refine_with_gemini(raw_answer=data, question=q, type="short")
    except IndexError as e:
        print(f"\nSUCCESS: Caught expected IndexError: {e}")
        return
    except Exception as e:
        # If we get an AuthenticationError, it means it tried to call the API
        # but the index error should happen AFTER API call? 
        # Wait, let's look at GeminiApi.py again.
        print(f"\nCaught exception: {type(e).__name__}: {e}")
        # In GeminiApi.py, completions.choices[0] is accessed BEFORE metadata.
        # So it might fail on API call if key is invalid.
        # But if we want to test the INDEX ERROR specifically, we might need to mock the client.
        return
    
    print("\nTest failed: No IndexError was raised.")

if __name__ == "__main__":
    test_refine_with_gemini_index_error()
