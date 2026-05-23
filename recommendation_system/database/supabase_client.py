# database/supabase_client.py
from config.settings import SUPABASE_URL, SUPABASE_KEY, USE_SUPABASE
try:
    from supabase import create_client, Client
except Exception:
    create_client = None
    Client = None

supabase = None
if USE_SUPABASE and create_client is not None:
    try:
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as e:
        print("Warning: Supabase client init failed:", e)
        supabase = None
else:
    supabase = None
