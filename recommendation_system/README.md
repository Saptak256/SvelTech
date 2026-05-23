# SVELTECH Recommendation System

AI-powered outfit recommendation system with Supabase integration and enhanced online shopping capabilities.

## Features

- **AI Vision**: Extract clothing attributes using Gemini Vision API
- **Smart Recommendations**: Occasion-based outfit suggestions with scoring
- **Supabase Integration**: Store wardrobe items and user preferences
- **Enhanced Shopping**: Google Custom Search integration for online recommendations
- **Production Ready**: Clean, modular architecture with proper error handling

## Architecture

```
recommendation_system/
├── config/                 # Configuration and settings
├── core/                   # Core utilities and sample data
├── database/              # Supabase client and operations
├── embeddings/            # Image and text embeddings
├── items/                 # Item processing and wardrobe loading
├── reco/                  # Recommendation algorithms
├── services/              # External service integrations
├── vision/                # AI vision attribute extraction
└── main.py               # Main API entry point
```

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd recommendation_system
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Set up environment variables:
```bash
# Create .env file with your API keys
touch .env
# Add your environment variables (see below)
```

## Environment Variables

Required variables in `.env`:

```env
# Gemini API
GEMINI_API_KEY=your_gemini_api_key

# Supabase
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key

# Google Custom Search (for enhanced shopping)
GOOGLE_API_KEY=your_google_api_key
GOOGLE_CSE_ID=your_custom_search_engine_id

# Vertex AI (optional)
VERTEX_AI_PROJECT=your-gcp-project-id
VERTEX_AI_LOCATION=us-central1
```

## Database Setup

Run the migration in your Supabase project:
```sql
-- See migrations/001_supabase_setup.sql
```

## Usage

### Module Usage

```python
from main import load_wardrobe, get_recommendations

# Load user's wardrobe
wardrobe = load_wardrobe("user-uuid")

# Get recommendations for different occasions
business_recs = get_recommendations(wardrobe, "business")
casual_recs = get_recommendations(wardrobe, "casual")
formal_recs = get_recommendations(wardrobe, "formal")
```

### API Usage

Start the API server:
```bash
python api.py
# or
uvicorn api:app --reload
```

#### API Endpoints

**GET /**
Health check endpoint

**POST /recommendations**
Get outfit recommendations
```python
{
    "user_id": "user-uuid",
    "occasion_type": "business",
    "event_time": "2024-01-15T14:00:00Z",
    "location": {"city": "New York", "weather": "cold"},
    "min_score": 0.6
}
```

**POST /wardrobe/items**
Add item to wardrobe
```python
{
    "user_id": "user-uuid",
    "image_url": "https://example.com/shirt.jpg",
    "category": "shirt",
    "color": "blue",
    "tags": ["formal", "business"],
    "season": "all"
}
```

**GET /wardrobe/{user_id}**
Get user's wardrobe

**POST /users/preferences**
Update user preferences
```python
{
    "user_id": "user-uuid",
    "preferences": ["minimal", "business casual"],
    "measurements": {"height": 175, "weight": 70}
}
```

**GET /users/{user_id}/preferences**
Get user preferences

**GET /health**
Detailed health check

#### API Documentation
Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### API Response Format

```python
{
    'suitable_items': [
        {
            'item': {...},
            'score': 0.85,
            'factors': {...}
        }
    ],
    'online_recommendations': [
        {
            'title': 'Product Name',
            'price': 99.99,
            'link': 'https://...',
            'image_url': 'https://...',
            'relevance_score': 0.92
        }
    ],
    'metadata': {
        'total_items_scored': 10,
        'suitable_items_count': 3,
        'has_online_recommendations': True
    }
}
```

## Database Operations

### Add Wardrobe Item
```python
from database.write_ops import add_wardrobe_item

item = add_wardrobe_item(
    user_id="user-uuid",
    image_url="https://example.com/shirt.jpg",
    category="shirt",
    color="blue",
    tags=["formal", "business"],
    season="all"
)
```

### Update User Preferences
```python
from database.write_ops import update_user_preferences

update_user_preferences(
    user_id="user-uuid",
    preferences=["minimal", "business casual"],
    measurements={"height": 175, "weight": 70}
)
```

## Configuration

The system can be configured through environment variables:

- `EMBED_DIM`: Embedding dimension (default: 768)
- `MAX_ONLINE_RESULTS`: Maximum online recommendations (default: 5)
- `REQUEST_TIMEOUT`: Request timeout in seconds (default: 15)

## Error Handling

The system includes comprehensive error handling:
- Graceful fallbacks when services are unavailable
- Proper logging for debugging
- Sample data fallback when database is empty

## Security

- Row Level Security (RLS) enabled on Supabase tables
- API keys loaded from environment variables
- No hardcoded credentials

## Performance

- Efficient vector similarity calculations
- Cached embeddings where possible
- Optimized database queries with proper indexes

## Deployment

### Docker Deployment

Build and run with Docker:
```bash
# Build image
docker build -t recommendation-api .

# Run container
docker run -p 8000:8000 --env-file .env recommendation-api
```

### GCP Cloud Run Deployment

1. Build and push to Google Container Registry:
```bash
# Configure gcloud
gcloud auth configure-docker

# Build and tag
docker build -t gcr.io/PROJECT-ID/recommendation-api .

# Push
docker push gcr.io/PROJECT-ID/recommendation-api
```

2. Deploy to Cloud Run:
```bash
gcloud run deploy recommendation-api \
    --image gcr.io/PROJECT-ID/recommendation-api \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated \
    --set-env-vars="GEMINI_API_KEY=$GEMINI_API_KEY,SUPABASE_URL=$SUPABASE_URL,SUPABASE_KEY=$SUPABASE_KEY"
```

### Environment Variables for Production

Set these in your deployment platform:
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_KEY`
- `GOOGLE_API_KEY` (for enhanced shopping)
- `GOOGLE_CSE_ID`
- `VERTEX_AI_PROJECT` (optional)
- `VERTEX_AI_LOCATION` (optional)

## Support

For issues and questions:
1. Check the logs for error messages
2. Verify all environment variables are set
3. Ensure Supabase migration has been run
4. Confirm API keys are valid and have proper permissions
