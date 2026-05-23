"""
Enhanced shopping service with AI-powered recommendations.
Uses Google Custom Search, PyTrends, and Vertex AI for intelligent product recommendations.
"""
import os
import logging
import math
from typing import List, Dict, Optional, Any
import requests
from pytrends.request import TrendReq

try:
    from google.cloud import aiplatform
except ImportError:
    aiplatform = None

from config.settings import (
    GOOGLE_API_KEY,
    GOOGLE_CSE_ID,
    VERTEX_AI_PROJECT,
    VERTEX_AI_LOCATION,
    REQUEST_TIMEOUT
)

logger = logging.getLogger(__name__)

class EnhancedShoppingService:
    """Enhanced shopping service with AI-powered recommendations."""
    
    def __init__(self):
        self.search_url = "https://www.googleapis.com/customsearch/v1"
        self.pytrends = TrendReq(hl='en-US', tz=360)
        self.vertex_ai_client = None
        self._initialize_vertex_ai()
        
    def _initialize_vertex_ai(self):
        """Initialize Vertex AI client if credentials are available."""
        try:
            if aiplatform and VERTEX_AI_PROJECT:
                self.vertex_ai_client = aiplatform.gapic.PredictionServiceClient(
                    client_options={"api_endpoint": f"{VERTEX_AI_LOCATION}-aiplatform.googleapis.com"}
                )
        except Exception as e:
            logger.warning(f"Could not initialize Vertex AI client: {str(e)}")
            self.vertex_ai_client = None

    def get_recommendations(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        """
        Get enhanced shopping recommendations.
        
        Args:
            query: Search query string
            max_results: Maximum number of results to return
            
        Returns:
            List of recommended products with details
        """
        try:
            # Step 1: Expand query using Vertex AI
            expanded_query = self._expand_query_with_ai(query)
            logger.info(f"Expanded query: {expanded_query}")
            
            # Step 2: Fetch items from Google CSE
            search_results = self._google_custom_search(expanded_query, max_results=50)
            if not search_results:
                logger.warning("No search results found")
                return []
                
            # Step 3: Get popularity data from PyTrends
            popularity_scores = self._get_popularity_scores(
                expanded_query, 
                [item['title'] for item in search_results]
            )
            
            # Step 4: Rank and clean results
            ranked_items = self._rank_results(
                query=expanded_query,
                items=search_results,
                popularity_scores=popularity_scores
            )
            
            return ranked_items[:max_results]
            
        except Exception as e:
            logger.error(f"Error in get_recommendations: {str(e)}", exc_info=True)
            return []

    def _expand_query_with_ai(self, query: str) -> str:
        """Expand search query using Vertex AI or basic expansion."""
        try:
            if self.vertex_ai_client:
                # TODO: Implement actual Vertex AI query expansion
                return f"{query} fashion clothing"
            return f"{query} clothing"
            
        except Exception as e:
            logger.warning(f"Error in query expansion: {str(e)}")
            return query

    def _google_custom_search(self, query: str, max_results: int = 50) -> List[Dict[str, Any]]:
        """Fetch search results from Google Custom Search JSON API."""
        if not GOOGLE_API_KEY or not GOOGLE_CSE_ID:
            logger.warning("Google API key or CSE ID not configured")
            return []

        params = {
            'key': GOOGLE_API_KEY,
            'cx': GOOGLE_CSE_ID,
            'q': query,
            'num': min(max_results, 10),  # Max 10 results per request
            'tbm': 'shop'
        }
        
        try:
            response = requests.get(
                self.search_url,
                params=params,
                timeout=REQUEST_TIMEOUT
            )
            response.raise_for_status()
            results = response.json().get('items', [])
            
            products = []
            for item in results:
                try:
                    price_str = item.get('pagemap', {}).get('offer', [{}])[0].get('price', '0')
                    price = float(price_str) if price_str.replace('.', '').isdigit() else 0.0
                    
                    products.append({
                        'id': item.get('productId', ''),
                        'title': item.get('title', ''),
                        'link': item.get('link', ''),
                        'price': price,
                        'image_url': item.get('pagemap', {}).get('cse_image', [{}])[0].get('src', ''),
                        'merchant': item.get('pagemap', {}).get('product', [{}])[0].get('brand', {}).get('name', 'Unknown'),
                        'rating': float(item.get('pagemap', {}).get('aggregaterating', [{}])[0].get('ratingvalue', 0)),
                        'reviews': int(item.get('pagemap', {}).get('aggregaterating', [{}])[0].get('reviewcount', 0)),
                    })
                except Exception as e:
                    logger.warning(f"Error processing search result: {str(e)}")
                    continue
                    
            return products
            
        except Exception as e:
            logger.error(f"Error in Google Custom Search: {str(e)}")
            return []

    def _get_popularity_scores(self, query: str, titles: List[str]) -> Dict[str, float]:
        """Get popularity scores using PyTrends."""
        try:
            self.pytrends.build_payload([query], timeframe='today 3-m')
            interest_df = self.pytrends.interest_over_time()
            base_interest = interest_df[query].mean() if not interest_df.empty else 1.0
            
            scores = {}
            for title in titles:
                try:
                    if len(title.split()) > 5:
                        title = ' '.join(title.split()[:5])
                    self.pytrends.build_payload([title], timeframe='today 3-m')
                    title_interest = self.pytrends.interest_over_time()
                    scores[title] = title_interest[title].mean() / max(base_interest, 1) if not title_interest.empty else 0.5
                except Exception as e:
                    logger.debug(f"Could not get trends for '{title}': {str(e)}")
                    scores[title] = 0.5
                    
            return scores
            
        except Exception as e:
            logger.warning(f"Error getting popularity scores: {str(e)}")
            return {title: 0.5 for title in titles}

    def _rank_results(
        self,
        query: str,
        items: List[Dict[str, Any]],
        popularity_scores: Dict[str, float]
    ) -> List[Dict[str, Any]]:
        """Rank items using a combination of factors."""
        try:
            for item in items:
                # Base score
                score = 0.0
                
                # Popularity (30% weight)
                score += 0.3 * popularity_scores.get(item['title'], 0.5)
                
                # Rating (30% weight, normalized to 0-1)
                rating = min(item.get('rating', 0) / 5.0, 1.0)
                score += 0.3 * rating
                
                # Reviews (20% weight, log-scaled)
                reviews = min(math.log10(item.get('reviews', 0) + 1) / 2.0, 1.0)
                score += 0.2 * reviews
                
                # Price (20% weight, lower is better)
                price = item.get('price', 0)
                if price > 0:
                    price_score = 1.0 / (1.0 + (price / 100.0))
                    score += 0.2 * price_score
                
                item['relevance_score'] = min(max(score, 0), 1.0)
                item['search_query'] = query
            
            # Sort by relevance score
            return sorted(items, key=lambda x: x['relevance_score'], reverse=True)
            
        except Exception as e:
            logger.error(f"Error in ranking results: {str(e)}")
            # Fallback to sorting by rating and reviews
            return sorted(
                items,
                key=lambda x: (x.get('rating', 0) * x.get('reviews', 0)),
                reverse=True
            )

# Singleton instance
enhanced_shopping_service = EnhancedShoppingService()
