import os

import dotenv

dotenv.load_dotenv()

class Config:
    def __init__(self):
        self.gemini_key = os.getenv("GEMINI_API_KEY")

    def get_api_key(self):
        return self.gemini_key