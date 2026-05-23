"""
Occasion-based scoring for wardrobe items.

This module provides functionality to score wardrobe items based on their
suitability for specific occasions, with support for online recommendations
when local items are insufficient.
"""
import datetime
import logging
import os
from dataclasses import dataclass
from typing import Dict, List, Optional, Any

import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

@dataclass
class OccasionScoringConfig:
    """Configuration for occasion-based scoring."""
    # Thresholds (0-1 scale)
    min_suitability_score: float = 0.6  # Items below this are considered unsuitable
    high_suitability_threshold: float = 0.8  # Items above this are highly suitable
    # Time-based thresholds (in hours)
    urgent_threshold: int = 24  # Considered urgent if event is within this many hours
    # Online shopping configuration
    enable_online_shopping: bool = True
    max_online_results: int = 5
    shipping_time_buffer_hours: int = 48  # Buffer time needed for shipping

class OccasionScorer:
    """Scores wardrobe items for specific occasions and provides recommendations."""
    
    def __init__(self, config: Optional[OccasionScoringConfig] = None):
        """Initialize the occasion scorer.
        
        Args:
            config: Optional configuration. If not provided, defaults will be used.
        """
        self.config = config or OccasionScoringConfig()
        self.shopping_api_key = os.getenv('SHOPPING_API_KEY')
    
    def calculate_time_urgency(self, event_time: datetime.datetime) -> float:
        """Calculate urgency score based on time until event.
        
        Args:
            event_time: The datetime of the event
            
        Returns:
            float: Urgency score between 0 (not urgent) and 1 (very urgent)
        """
        now = datetime.datetime.now()
        time_until_event = (event_time - now).total_seconds() / 3600  # hours
        
        if time_until_event <= 0:
            return 1.0  # Event already started or happening now
            
        if time_until_event <= self.config.urgent_threshold:
            return 1.0  # Very urgent
        elif time_until_event <= self.config.urgent_threshold * 3:
            return 0.7  # Moderately urgent
        return 0.3  # Not urgent
    
    def score_item_for_occasion(
        self,
        item: Dict[str, Any],
        occasion_type: str,
        event_time: Optional[datetime.datetime] = None,
        location: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """Score an item's suitability for a given occasion.
        
        Args:
            item: Wardrobe item with attributes
            occasion_type: Type of occasion (e.g., 'business', 'casual', 'formal')
            event_time: Datetime of the event
            location: Dictionary with location details (city, country, etc.)
            
        Returns:
            Dict containing score and metadata
        """
        base_score = 0.5
        factors = {}
        
        # 1. Basic type matching
        item_type = item.get('type', '').lower()
        if occasion_type.lower() == 'business' and item_type in ['suit', 'dress_shirt', 'blazer']:
            base_score += 0.3
            factors['type_match'] = 'high'
        elif occasion_type.lower() == 'casual' and item_type in ['t-shirt', 'jeans', 'sneakers']:
            base_score += 0.3
            factors['type_match'] = 'high'
        elif occasion_type.lower() == 'formal' and item_type in ['suit', 'tuxedo', 'evening_gown']:
            base_score += 0.4
            factors['type_match'] = 'high'
        
        # 2. Color appropriateness
        color = item.get('color', '').lower()
        if occasion_type.lower() == 'business' and color in ['navy', 'black', 'gray', 'white']:
            base_score += 0.2
            factors['color_appropriate'] = True
        elif occasion_type.lower() == 'casual' and color in ['blue', 'white', 'black', 'gray']:
            base_score += 0.1
            factors['color_appropriate'] = True
        
        # 3. Condition check
        if item.get('condition', 'good') != 'good':
            base_score -= 0.2
            factors['poor_condition'] = True
            
        # 4. Time-based adjustments
        if event_time:
            urgency = self.calculate_time_urgency(event_time)
            # If very urgent, be more lenient with scoring
            if urgency > 0.8 and base_score < self.config.min_suitability_score:
                base_score += 0.15 * urgency
                factors['urgency_boost'] = True
        
        # 5. Location-based adjustments (e.g., weather, local customs)
        if location:
            # Add location-based scoring logic
            # For example, adjust for weather or local dress codes
            pass
            
        # Ensure score is within bounds
        final_score = max(0, min(1.0, base_score))
        
        return {
            'score': final_score,
            'is_suitable': final_score >= self.config.min_suitability_score,
            'factors': factors
        }
    
    def find_online_recommendations(
        self,
        occasion_type: str,
        budget: Optional[float] = None,
        location: Optional[Dict[str, str]] = None,
        event_time: Optional[datetime.datetime] = None
    ) -> List[Dict[str, Any]]:
        """Find online shopping recommendations for the occasion.
        
        Args:
            occasion_type: Type of occasion
            budget: Maximum budget for items
            location: User's location for local results
            event_time: When the event is happening
            
        Returns:
            List of recommended items with details
        """
        if not self.config.enable_online_shopping or not self.shopping_api_key:
            logger.warning("Online shopping is disabled or not configured")
            return []
            
        try:
            # This is a placeholder for actual API integration
            # You would typically call an e-commerce API here
            query = self._build_shopping_query(occasion_type, budget, location, event_time)
            
            # Mock response for demonstration
            # In a real implementation, you would make an API call here
            # response = requests.get(
            #     "https://api.shopping-service.com/search",
            #     params={
            #         'q': query,
            #         'api_key': self.shopping_api_key,
            #         'limit': self.config.max_online_results
            #     }
            # )
            # response.raise_for_status()
            # return response.json()
            
            return [{
                'title': f"Recommended {occasion_type} outfit",
                'price': 99.99,
                'url': "https://example.com/recommended-item",
                'delivery_time': "2-3 days",
                'image_url': "https://example.com/image.jpg",
                'score': 0.85,
                'source': 'example.com'
            }]
        except requests.RequestException as e:
            logger.error(f"Error fetching online recommendations: {str(e)}")
            return []
        except Exception as e:
            logger.error(f"Unexpected error in find_online_recommendations: {str(e)}")
            return []
    
    def _build_shopping_query(
        self,
        occasion_type: str,
        budget: Optional[float],
        location: Optional[Dict[str, str]],
        event_time: Optional[datetime.datetime]
    ) -> str:
        """Build a search query for shopping API."""
        query_parts = [occasion_type, "outfit"]
        
        if budget:
            query_parts.append(f"under ${budget}")
            
        if location:
            query_parts.append(f"near {location.get('city', '')}")
            
        if event_time:
            days_until = (event_time - datetime.datetime.now()).days
            if days_until < 3:
                query_parts.append("express delivery")
                
        return " ".join(query_parts)

def recommend_outfits_with_threshold(
    wardrobe_items: List[Dict[str, Any]],
    occasion_type: str,
    event_time: Optional[datetime.datetime] = None,
    location: Optional[Dict[str, str]] = None,
    min_score: float = 0.6,
    max_online_recommendations: int = 3,
    config: Optional[OccasionScoringConfig] = None
) -> Dict[str, Any]:
    """Recommend outfits with threshold-based filtering and online fallback.
    
    Args:
        wardrobe_items: List of wardrobe items
        occasion_type: Type of occasion
        event_time: When the event is happening
        location: User's location
        min_score: Minimum score for an item to be considered suitable
        max_online_recommendations: Max number of online recommendations to return
        config: Optional configuration for the scorer
        
    Returns:
        Dictionary containing:
        - suitable_items: List of suitable items from wardrobe
        - online_recommendations: List of online recommendations
        - metadata: Additional information about the recommendations
    """
    if config is None:
        config = OccasionScoringConfig(min_suitability_score=min_score)
    else:
        config.min_suitability_score = min_score
        
    scorer = OccasionScorer(config)
    
    # Score all items
    scored_items = []
    for item in wardrobe_items:
        score_result = scorer.score_item_for_occasion(
            item=item,
            occasion_type=occasion_type,
            event_time=event_time,
            location=location
        )
        if score_result['is_suitable']:
            scored_items.append({
                'item': item,
                'score': score_result['score'],
                'factors': score_result['factors']
            })
    
    # Sort by score (highest first)
    scored_items.sort(key=lambda x: x['score'], reverse=True)
    
    # Get online recommendations if enabled and no suitable items found
    online_recommendations = []
    if config.enable_online_shopping and (not scored_items or len(scored_items) < 3):
        try:
            from services.enhanced_shopping import enhanced_shopping_service
            from config.settings import ENHANCED_SHOPPING_ENABLED
            
            if ENHANCED_SHOPPING_ENABLED:
                # Map occasion type to search query
                search_map = {
                    'business': 'professional work attire',
                    'casual': 'casual everyday clothing',
                    'formal': 'formal evening wear',
                    'sport': 'athletic activewear',
                    'party': 'trendy party outfit'
                }
                
                search_query = f"{search_map.get(occasion_type.lower(), occasion_type)} {location.get('city', '') if location else ''}".strip()
                
                online_recommendations = enhanced_shopping_service.get_recommendations(
                    query=search_query,
                    max_results=max_online_recommendations
                )
                
                logger.info(f"Found {len(online_recommendations)} online recommendations")
            else:
                logger.info("Enhanced shopping not enabled")
                
        except Exception as e:
            logger.error(f"Error getting online recommendations: {str(e)}")
    
    return {
        'suitable_items': scored_items,
        'online_recommendations': online_recommendations,
        'metadata': {
            'total_items_scored': len(wardrobe_items),
            'suitable_items_count': len(scored_items),
            'min_score': min_score,
            'has_online_recommendations': len(online_recommendations) > 0
        }
    }
