# main.py
import datetime
from typing import Dict, List, Any, Optional

from items.wardrobe_loader import get_full_wardrobe
from reco.occasion_scoring import recommend_outfits_with_threshold

import logging
logger = logging.getLogger(__name__)

def load_wardrobe(user_id: str = "demo_user_1") -> List[Dict[str, Any]]:
    """Load wardrobe data for a user.
    
    Args:
        user_id: User ID (UUID string)
        
    Returns:
        List of wardrobe items
    """
    try:
        wardrobe = get_full_wardrobe(user_id, verbose=False, persist=False, upsert_embedding=False)
        if not wardrobe:
            logger.info(f"No wardrobe items found for user {user_id}")
        return wardrobe
    except Exception as e:
        logger.error(f"Error loading wardrobe: {str(e)}")
        return []

def get_recommendations(wardrobe: List[Dict[str, Any]], occasion_type: str, 
                       event_time: Optional[datetime.datetime] = None,
                       location: Optional[Dict[str, str]] = None,
                       min_score: float = 0.6) -> Dict[str, Any]:
    """Get occasion-based recommendations for a wardrobe.
    
    Args:
        wardrobe: List of wardrobe items
        occasion_type: Type of occasion (business, casual, formal)
        event_time: When the event is happening
        location: Location of the event
        min_score: Minimum score for items to be considered suitable
        
    Returns:
        Dictionary containing suitable items and online recommendations
    """
    return recommend_outfits_with_threshold(
        wardrobe_items=wardrobe,
        occasion_type=occasion_type,
        event_time=event_time,
        location=location,
        min_score=min_score
    )

# Configure logging
logging.basicConfig(
    level=logging.WARNING,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

# Public API
__all__ = ['load_wardrobe', 'get_recommendations']
