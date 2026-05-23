"""
FastAPI endpoints for the recommendation system.
"""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import logging

from main import load_wardrobe, get_recommendations
from database.write_ops import add_wardrobe_item, update_user_preferences
from database.read_ops import fetch_user_preferences

# Configure logging
logging.basicConfig(level=logging.WARNING)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="SVELTECH Recommendation API",
    description="AI-powered outfit recommendation system",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request/response
class RecommendationRequest(BaseModel):
    user_id: str = Field(..., description="User UUID")
    occasion_type: str = Field(..., description="Type of occasion (business, casual, formal)")
    event_time: Optional[str] = Field(None, description="Event time in ISO format")
    location: Optional[Dict[str, str]] = Field(None, description="Event location")
    min_score: float = Field(0.6, ge=0.0, le=1.0, description="Minimum score threshold")

class WardrobeItemRequest(BaseModel):
    user_id: str = Field(..., description="User UUID")
    image_url: str = Field(..., description="Image URL")
    category: str = Field(..., description="Item category")
    color: str = Field(..., description="Item color")
    tags: List[str] = Field(default=[], description="Item tags")
    season: str = Field(default="all", description="Season")

class UserPreferencesRequest(BaseModel):
    user_id: str = Field(..., description="User UUID")
    preferences: List[str] = Field(default=[], description="User preferences")
    measurements: Dict[str, Any] = Field(default={}, description="User measurements")

class RecommendationResponse(BaseModel):
    suitable_items: List[Dict[str, Any]]
    online_recommendations: List[Dict[str, Any]]
    metadata: Dict[str, Any]

class WardrobeItemResponse(BaseModel):
    id: str
    user_id: str
    image_url: str
    category: str
    color: str
    tags: List[str]
    season: str
    created_at: str

class UserPreferencesResponse(BaseModel):
    user_id: str
    preferences: List[str]
    measurements: Dict[str, Any]

# API Endpoints

@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "healthy", "service": "recommendation-api"}

@app.post("/recommendations", response_model=RecommendationResponse)
async def get_user_recommendations(request: RecommendationRequest):
    """
    Get outfit recommendations for a user based on occasion.
    
    Args:
        request: Recommendation request with user_id and occasion_type
        
    Returns:
        Recommendation response with suitable items and online suggestions
    """
    try:
        # Load user's wardrobe
        wardrobe = load_wardrobe(request.user_id)
        
        if not wardrobe:
            logger.warning(f"No wardrobe items found for user {request.user_id}")
        
        # Parse event_time if provided
        event_time = None
        if request.event_time:
            from datetime import datetime
            try:
                event_time = datetime.fromisoformat(request.event_time.replace('Z', '+00:00'))
            except ValueError:
                logger.warning(f"Invalid event_time format: {request.event_time}")
        
        # Get recommendations
        recommendations = get_recommendations(
            wardrobe=wardrobe,
            occasion_type=request.occasion_type,
            event_time=event_time,
            location=request.location,
            min_score=request.min_score
        )
        
        return RecommendationResponse(**recommendations)
        
    except Exception as e:
        logger.error(f"Error getting recommendations: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/wardrobe/items", response_model=WardrobeItemResponse)
async def add_wardrobe_item_endpoint(request: WardrobeItemRequest):
    """
    Add a new item to user's wardrobe.
    
    Args:
        request: Wardrobe item details
        
    Returns:
        Created item details
    """
    try:
        item = add_wardrobe_item(
            user_id=request.user_id,
            image_url=request.image_url,
            category=request.category,
            color=request.color,
            tags=request.tags,
            season=request.season
        )
        
        if not item:
            raise HTTPException(status_code=400, detail="Failed to add wardrobe item")
        
        return WardrobeItemResponse(**item)
        
    except Exception as e:
        logger.error(f"Error adding wardrobe item: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/wardrobe/{user_id}")
async def get_user_wardrobe(user_id: str):
    """
    Get all items in user's wardrobe.
    
    Args:
        user_id: User UUID
        
    Returns:
        List of wardrobe items
    """
    try:
        wardrobe = load_wardrobe(user_id)
        return {
            "user_id": user_id,
            "items": wardrobe,
            "count": len(wardrobe)
        }
        
    except Exception as e:
        logger.error(f"Error loading wardrobe: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/users/preferences", response_model=UserPreferencesResponse)
async def update_user_preferences_endpoint(request: UserPreferencesRequest):
    """
    Update user preferences and measurements.
    
    Args:
        request: User preferences and measurements
        
    Returns:
        Updated user preferences
    """
    try:
        success = update_user_preferences(
            user_id=request.user_id,
            preferences=request.preferences,
            measurements=request.measurements
        )
        
        if not success:
            raise HTTPException(status_code=400, detail="Failed to update user preferences")
        
        return UserPreferencesResponse(
            user_id=request.user_id,
            preferences=request.preferences,
            measurements=request.measurements
        )
        
    except Exception as e:
        logger.error(f"Error updating user preferences: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/users/{user_id}/preferences")
async def get_user_preferences_endpoint(user_id: str):
    """
    Get user preferences and measurements.
    
    Args:
        user_id: User UUID
        
    Returns:
        User preferences and measurements
    """
    try:
        preferences = fetch_user_preferences(user_id)
        
        if not preferences:
            return {
                "user_id": user_id,
                "preferences": [],
                "measurements": {}
            }
        
        return preferences
        
    except Exception as e:
        logger.error(f"Error fetching user preferences: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/health")
async def health_check():
    """Detailed health check."""
    return {
        "status": "healthy",
        "service": "recommendation-api",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
