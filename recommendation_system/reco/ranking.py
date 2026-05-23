# reco/ranking.py
from reco.similarity import cos_sim
from embeddings.text_embeddings import get_text_embedding_gemini
import numpy as np
from functools import lru_cache

def color_score(item_color, occasion_text):
    occasion_text = (occasion_text or "").lower()
    if not item_color:
        return 0.5
    if 'formal' in occasion_text or 'interview' in occasion_text:
        if item_color.lower() in ['navy','black','white','beige','gray','grey']:
            return 1.0
        return 0.2
    return 0.6

def combined_score(item, occasion_vec, occasion_text, weights=(0.7,0.2,0.1)):
    emb_sim = cos_sim(item['embedding'], occasion_vec) if item.get('embedding') is not None else 0.0
    formality_target = 5.0 if ('formal' in (occasion_text or "").lower() or 'interview' in (occasion_text or "").lower()) else 2.0
    formality = float(item.get('formality', 2.0))
    formality_diff = 1.0 - abs(formality - formality_target) / 5.0
    cscore = color_score(item.get('color'), occasion_text)
    return weights[0]*emb_sim + weights[1]*formality_diff + weights[2]*cscore

@lru_cache(maxsize=256)
def occasion_embedding_cached(occasion_text):
    vec = get_text_embedding_gemini(occasion_text)
    arr = np.array(vec, dtype=np.float32)
    arr = arr / (np.linalg.norm(arr) + 1e-12)
    return arr.tobytes()

def get_cached_occasion_vec(occasion_text):
    b = occasion_embedding_cached(occasion_text)
    arr = np.frombuffer(b, dtype=np.float32)
    if np.linalg.norm(arr) == 0:
        return arr
    return arr / np.linalg.norm(arr)

def pick_best_by_type(wardrobe_items, occ_vec, occ_text, typ):
    cand = [it for it in wardrobe_items if (it.get('type')==typ or (it.get('categories') and typ in [c.lower() for c in it.get('categories')]))]
    if not cand:
        return None
    scored = [(it, combined_score(it, occ_vec, occ_text)) for it in cand]
    scored.sort(key=lambda x: x[1], reverse=True)
    return scored[0][0]

def build_outfit_from_items(wardrobe_items, occ_text):
    occ_vec = get_cached_occasion_vec(occ_text)
    top = pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'shirt') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 't-shirt') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'tshirt')
    bottom = pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'chinos') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'jeans') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'trousers')
    layer = pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'blazer') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'jacket') or pick_best_by_type(wardrobe_items, occ_vec, occ_text, 'coat')
    return {
        'top': top,
        'bottom': bottom,
        'layer': layer
    }

def generate_outfit_recommendations_pairwise(wardrobe_items, top_k=10):
    """Generate outfit recommendations by finding top-k most similar item pairs."""
    pairs = []
    n = len(wardrobe_items)
    for i in range(n):
        for j in range(i+1, n):
            item1, item2 = wardrobe_items[i], wardrobe_items[j]
            if item1.get('embedding') and item2.get('embedding'):
                score = cos_sim(item1['embedding'], item2['embedding'])
                pairs.append({'item1': item1, 'item2': item2, 'score': score})
    
    # Sort by score in descending order and return top-k
    pairs.sort(key=lambda x: x['score'], reverse=True)
    return pairs[:top_k]

def get_body_type_score(item, user_height_cm, user_weight_kg):
    """Calculate a score based on how well the item fits the user's body type.
    Returns a score between 0.5 (poor fit) and 1.5 (excellent fit).
    """
    if not item.get('size') or user_height_cm is None or user_weight_kg is None:
        return 1.0  # Neutral score if data is missing
    
    # Calculate BMI (Body Mass Index) for basic body type classification
    height_m = user_height_cm / 100
    bmi = user_weight_kg / (height_m * height_m)
    
    # Get item details
    item_size = item.get('size', '').lower()
    item_fit = item.get('fit', 'regular').lower()
    item_type = item.get('type', '').lower()
    
    # Initialize base score
    score = 1.0
    
    # Adjust score based on BMI and item characteristics
    if bmi < 18.5:  # Underweight
        if 'slim' in item_fit or 'skinny' in item_fit:
            score *= 1.2  # Slim fits look good on slender frames
        if 'oversized' in item_fit and 'top' in item_type:
            score *= 0.7  # Oversized tops might be too overwhelming
            
    elif 18.5 <= bmi < 25:  # Normal weight
        # Most fits work well, slight preference for regular/slim
        if 'regular' in item_fit or 'slim' in item_fit:
            score *= 1.1
            
    elif 25 <= bmi < 30:  # Overweight
        if 'relaxed' in item_fit or 'loose' in item_fit:
            score *= 1.2
        if 'slim' in item_fit or 'skinny' in item_fit:
            score *= 0.8
            
    else:  # Obese
        if 'relaxed' in item_fit or 'loose' in item_fit or 'oversized' in item_fit:
            score *= 1.3
        if 'slim' in item_fit or 'skinny' in item_fit:
            score *= 0.6
    
    # Adjust for height proportions (simplified)
    if user_height_cm < 165:  # Petite
        if 'cropped' in item_type or 'ankle' in item_type:
            score *= 1.2  # These can help elongate the silhouette
            
    elif user_height_cm > 185:  # Tall
        if 'long' in item_type or 'tall' in item_type:
            score *= 1.2  # Prefer longer cuts for tall users
    
    # Ensure score stays within reasonable bounds
    return max(0.5, min(1.5, score))

def recommend_outfits_for_event(wardrobe_items, user_preferences, event_details, top_k=3, 
                             user_height_cm=None, user_weight_kg=None):
    """
    Recommend outfits based on user preferences, body measurements, and event details.
    
    Args:
        wardrobe_items: List of clothing items with embeddings
        user_preferences: Dictionary of user style preferences
        event_details: String describing the event/occasion
        top_k: Number of outfit recommendations to return
        user_height_cm: User's height in centimeters (optional)
        user_weight_kg: User's weight in kilograms (optional)
        
    Returns:
        List of recommended outfits with similarity scores
    """
    # Combine user preferences, body measurements, and event details into a single query
    body_info = ""
    if user_height_cm and user_weight_kg:
        height_ft = user_height_cm / 30.48
        weight_lbs = user_weight_kg * 2.20462
        body_info = f"""
    Body Measurements:
    - Height: {user_height_cm} cm ({height_ft:.1f} ft)
    - Weight: {user_weight_kg} kg ({weight_lbs:.1f} lbs)
    """
    
    query_text = f"""
    User Style Preferences:
    - Preferred colors: {user_preferences.get('preferred_colors', 'no specific preference')}
    - Preferred styles: {user_preferences.get('preferred_styles', 'no specific preference')}
    - Preferred fits: {user_preferences.get('preferred_fits', 'no specific preference')}
    - Preferred brands: {user_preferences.get('preferred_brands', 'no specific preference')}
    {body_info}
    Event Details:
    {event_details}
    """
    
    # Get embedding for the combined query
    query_embedding = get_text_embedding_gemini(query_text)
    
    # Calculate similarity scores for each item
    scored_items = []
    for item in wardrobe_items:
        if not item.get('embedding'):
            continue
            
        # Calculate base similarity score
        similarity = cos_sim(query_embedding, item['embedding'])
        
        # Apply preference boosts
        if 'color' in item and 'preferred_colors' in user_preferences:
            if item['color'].lower() in [c.lower() for c in user_preferences['preferred_colors']]:
                similarity *= 1.2  # 20% boost for preferred colors
                
        if 'style' in item and 'preferred_styles' in user_preferences:
            if item['style'].lower() in [s.lower() for s in user_preferences['preferred_styles']]:
                similarity *= 1.15  # 15% boost for preferred styles
        
        # Apply body type compatibility score
        body_score = get_body_type_score(item, user_height_cm, user_weight_kg)
        similarity *= body_score
        
        scored_items.append({
            'item': item,
            'score': similarity,
            'type': item.get('type', 'other')
        })
    
    # Sort items by score
    scored_items.sort(key=lambda x: x['score'], reverse=True)
    
    # Group items by type
    from collections import defaultdict
    items_by_type = defaultdict(list)
    for item in scored_items:
        items_by_type[item['type']].append(item)
    
    # Generate complete outfits
    outfits = []
    
    # Try to create top-k complete outfits
    for _ in range(top_k):
        outfit = {}
        
        # Try to get one item of each main type
        for item_type in ['top', 'bottom', 'outerwear', 'shoes']:
            if item_type in items_by_type and items_by_type[item_type]:
                # Get the highest scoring item of this type that's not already in the outfit
                for item in items_by_type[item_type]:
                    if item['item']['id'] not in [i['id'] for i in outfit.values() if i]:
                        outfit[item_type] = item['item']
                        break
        
        # Only add the outfit if it has at least a top and bottom
        if 'top' in outfit and 'bottom' in outfit:
            # Calculate average score for the outfit
            avg_score = sum(item['score'] for item in scored_items 
                          if item['item']['id'] in [i['id'] for i in outfit.values() if i]) / len(outfit)
            
            outfits.append({
                'items': outfit,
                'score': avg_score,
                'description': ' + '.join(f"{item.get('color', '')} {item.get('type', '')}" 
                                       for item in outfit.values() if item)
            })
    
    # Sort outfits by score and return top-k
    outfits.sort(key=lambda x: x['score'], reverse=True)
    return outfits[:top_k]
