import os
from dotenv import load_dotenv
import google.generativeai as genai

# Load .env file
load_dotenv()

def get_gemini_client():
    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY not set!")

    genai.configure(api_key=api_key)
    return genai
