# database/read_ops.py
from database.supabase_client import supabase
from core.sample_data import wardrobe_df
from config.settings import USE_SUPABASE
import logging

logger = logging.getLogger(__name__)

def fetch_wardrobe_row(item_id):
    """Fetch a single wardrobe item by ID."""
    if not USE_SUPABASE or supabase is None:
        return None
    try:
        resp = supabase.table('wardrobe').select('*').eq('id', item_id).limit(1).execute()
        if getattr(resp, "error", None):
            logger.error(f"Supabase fetch error for {item_id}: {resp.error.message}")
            return None
        if resp.data and len(resp.data) > 0:
            return resp.data[0]
        return None
    except Exception as e:
        logger.error(f"Exception fetching row {item_id}: {e}")
        return None

def fetch_user_wardrobe(user_id):
    """
    Fetch wardrobe items for a user from Supabase.
    
    Args:
        user_id: User ID (str or uuid)
        
    Returns:
        List of wardrobe items as dictionaries
    """
    # First try with local sample data if Supabase is not configured
    if not USE_SUPABASE or supabase is None:
        logger.info("Using local sample data (Supabase not configured)")
        return wardrobe_df.to_dict(orient="records")
        
    try:
        # Fetch from Supabase
        resp = supabase.table("wardrobe").select("*").eq("user_id", user_id).execute()
        
        if getattr(resp, "error", None):
            logger.error(f"Supabase error: {resp.error.message}")
            # Fall back to sample data on error
            return wardrobe_df.to_dict(orient="records")
            
        if not resp.data:
            logger.info(f"No wardrobe items found for user {user_id}")
            return []
            
        # Transform Supabase data to match expected format
        transformed_items = []
        for item in resp.data:
            transformed_item = {
                'id': item['id'],
                'type': item.get('category', 'unknown'),  # Map category to type
                'image_path': None,
                'image_url': item.get('image_url'),
                'color': item.get('color', 'unknown'),
                'pattern': 'solid',  # Default pattern
                'season': item.get('season', ['all']),
                'formality': 2,  # Default formality
                'vibe': ['casual'],  # Default vibe
                # Keep original Supabase fields
                'user_id': item.get('user_id'),
                'tags': item.get('tags', []),
                'created_at': item.get('created_at')
            }
            transformed_items.append(transformed_item)
            
        return transformed_items
        
    except Exception as e:
        logger.error(f"Error fetching wardrobe for user {user_id}: {e}")
        # Return sample data as fallback
        return wardrobe_df.to_dict(orient="records")

def fetch_user_preferences(user_id):
    """
    Fetch user preferences from Supabase.
    
    Args:
        user_id: User ID (str or uuid)
        
    Returns:
        Dictionary with user preferences and measurements
    """
    if not USE_SUPABASE or supabase is None:
        return {
            'preferences': [],
            'measurements': {}
        }
        
    try:
        resp = supabase.table("users").select("preferences, measurements").eq("id", user_id).execute()
        
        if getattr(resp, "error", None):
            logger.error(f"Error fetching user preferences: {resp.error.message}")
            return {
                'preferences': [],
                'measurements': {}
            }
            
        if resp.data and len(resp.data) > 0:
            return resp.data[0]
            
        return {
            'preferences': [],
            'measurements': {}
        }
        
    except Exception as e:
        logger.error(f"Error fetching user preferences for {user_id}: {e}")
        return {
            'preferences': [],
            'measurements': {}
        }
