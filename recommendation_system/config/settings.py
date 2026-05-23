# config/settings.py
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Google Custom Search
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GOOGLE_CSE_ID = os.getenv("GOOGLE_CSE_ID")

# Vertex AI
VERTEX_AI_PROJECT = os.getenv("VERTEX_AI_PROJECT")
VERTEX_AI_LOCATION = os.getenv("VERTEX_AI_LOCATION", "us-central1")

# Embedding dimension
EMBED_DIM = int(os.getenv("EMBED_DIM", "768"))

# Enhanced Shopping Settings
ENHANCED_SHOPPING_ENABLED = bool(GOOGLE_API_KEY and GOOGLE_CSE_ID)
MAX_ONLINE_RESULTS = int(os.getenv("MAX_ONLINE_RESULTS", "5"))

# Request timeout
REQUEST_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT", "15"))

# Flags computed at runtime
USE_GEMINI = GEMINI_API_KEY is not None
USE_SUPABASE = (SUPABASE_URL is not None) and (SUPABASE_KEY is not None)
