# items/wardrobe_loader.py
import logging
from typing import List, Dict, Any, Optional
from database.read_ops import fetch_user_wardrobe
from items.build_item import build_clothing_item_object

logger = logging.getLogger(__name__)

def get_full_wardrobe(
    user_id: str,
    limit: Optional[int] = None,
    verbose: bool = False,
    persist: bool = True,
    upsert_embedding: bool = False
) -> List[Dict[str, Any]]:
    """Load and process a user's wardrobe.
    
    Args:
        user_id: The ID of the user whose wardrobe to load
        limit: Maximum number of items to process (None for no limit)
        verbose: Whether to print detailed progress information
        persist: Whether to persist the processed items
        upsert_embedding: Whether to update embeddings if they already exist
        
    Returns:
        List of processed wardrobe items
    """
    try:
        raw_items = fetch_user_wardrobe(user_id)
        if not raw_items:
            logger.warning(f"No items found in wardrobe for user {user_id}")
            return []
            
        processed = []
        for idx, item in enumerate(raw_items):
            if limit is not None and idx >= limit:
                if verbose:
                    print(f"Reached item limit of {limit}")
                break
                
            if not isinstance(item, dict):
                logger.warning(f"Skipping invalid item at index {idx}: {item}")
                continue
                
            item_id = item.get('id', f'unknown_{idx}')
            if verbose:
                print(f"Processing item {idx+1}/{len(raw_items)}: {item_id}")
                
            try:
                processed_item = build_clothing_item_object(
                    item,
                    persist=persist,
                    upsert_embedding=upsert_embedding
                )
                if processed_item:  # Only add if item was successfully processed
                    processed.append(processed_item)
            except Exception as e:
                logger.error(f"Error processing item {item_id}: {str(e)}", exc_info=verbose)
                continue
                
        if verbose:
            print(f"Successfully processed {len(processed)}/{len(raw_items)} items")
            
        return processed
        
    except Exception as e:
        logger.error(f"Error in get_full_wardrobe for user {user_id}: {str(e)}", exc_info=True)
        raise
