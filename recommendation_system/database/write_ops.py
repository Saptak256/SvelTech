# database/write_ops.py
from database.supabase_client import supabase
from config.settings import USE_SUPABASE
import logging

logger = logging.getLogger(__name__)

def store_item_metadata_in_supabase(item_id, attributes=None, categories=None, embedding=None, upsert_embedding=False):
    """
    Update wardrobe row with attributes, categories, and optionally embedding.
    No-op when Supabase not configured.
    """
    if not USE_SUPABASE or supabase is None:
        return None

    payload = {}
    if attributes is not None:
        payload['tags'] = attributes  # Map attributes to tags field
    if categories is not None:
        payload['category'] = categories[0] if categories else None  # Store first category
    if embedding is not None and upsert_embedding:
        payload['embedding'] = embedding

    if not payload:
        return None

    try:
        resp = supabase.table('wardrobe').update(payload).eq('id', item_id).execute()
        if getattr(resp, "error", None):
            logger.error(f"Supabase update error for {item_id}: {resp.error.message}")
            return None
        return resp.data
    except Exception as e:
        logger.error(f"Exception while storing metadata in Supabase for {item_id}: {e}")
        return None

def add_wardrobe_item(user_id, image_url=None, category=None, color=None, tags=None, season=None):
    """
    Add a new wardrobe item to Supabase.
    
    Args:
        user_id: User ID (uuid)
        image_url: URL of the item image
        category: Category of the item
        color: Color of the item
        tags: List of tags for the item
        season: Season(s) the item is suitable for
        
    Returns:
        Created item data or None
    """
    if not USE_SUPABASE or supabase is None:
        logger.warning("Supabase not configured, cannot add wardrobe item")
        return None
        
    try:
        item_data = {
            'user_id': user_id,
            'image_url': image_url,
            'category': category,
            'color': color,
            'tags': tags or [],
            'season': season
        }
        
        resp = supabase.table('wardrobe').insert(item_data).execute()
        
        if getattr(resp, "error", None):
            logger.error(f"Error adding wardrobe item: {resp.error.message}")
            return None
            
        return resp.data[0] if resp.data else None
        
    except Exception as e:
        logger.error(f"Exception adding wardrobe item: {e}")
        return None

def update_user_preferences(user_id, preferences=None, measurements=None):
    """
    Update user preferences and measurements.
    
    Args:
        user_id: User ID (uuid)
        preferences: List of preferences
        measurements: Dictionary of measurements
        
    Returns:
        Updated user data or None
    """
    if not USE_SUPABASE or supabase is None:
        logger.warning("Supabase not configured, cannot update user preferences")
        return None
        
    try:
        payload = {}
        if preferences is not None:
            payload['preferences'] = preferences
        if measurements is not None:
            payload['measurements'] = measurements
            
        if not payload:
            return None
            
        resp = supabase.table('users').update(payload).eq('id', user_id).execute()
        
        if getattr(resp, "error", None):
            logger.error(f"Error updating user preferences: {resp.error.message}")
            return None
            
        return resp.data[0] if resp.data else None
        
    except Exception as e:
        logger.error(f"Exception updating user preferences: {e}")
        return None

def delete_wardrobe_item(item_id, user_id):
    """
    Delete a wardrobe item.
    
    Args:
        item_id: Item ID (uuid)
        user_id: User ID (uuid) for verification
        
    Returns:
        True if successful, False otherwise
    """
    if not USE_SUPABASE or supabase is None:
        logger.warning("Supabase not configured, cannot delete wardrobe item")
        return False
        
    try:
        resp = supabase.table('wardrobe').delete().eq('id', item_id).eq('user_id', user_id).execute()
        
        if getattr(resp, "error", None):
            logger.error(f"Error deleting wardrobe item: {resp.error.message}")
            return False
            
        return True
        
    except Exception as e:
        logger.error(f"Exception deleting wardrobe item: {e}")
        return False
