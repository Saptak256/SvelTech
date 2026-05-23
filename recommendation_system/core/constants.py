# core/constants.py
CORE_CATEGORIES = [
    # Tops
    "t-shirt", "shirt", "polo", "tank", "crop top", "blouse", "tunic", "sweater", "hoodie", "cardigan",
    # Bottoms
    "jeans", "chinos", "trousers", "shorts", "skirt", "leggings",
    # Outerwear / Layers
    "blazer", "jacket", "coat", "overcoat", "parka", "windbreaker",
    # Footwear
    "sneakers", "boots", "loafers", "oxfords", "sandals", "heels",
    # Formalwear / Ethnic
    "suit", "dress", "kurta", "sherwani", "lehenga", "saree",
    # Active / Sport
    "activewear", "tracksuit", "sports-shorts",
    # Accessories
    "belt", "hat", "cap", "scarf", "gloves", "watch", "bag", "backpack",
    # Fabric / Material categories (common)
    "cotton", "linen", "denim", "leather", "wool", "silk", "polyester",
    # Patterns / motifs (as categories to store)
    "solid", "striped", "checked", "plaid", "graphic", "floral", "paisley",
    # Styles / vibes
    "casual", "smart-casual", "formal", "streetwear", "minimal", "vintage", "retro", "sporty",
    # Seasons / climate
    "summer", "winter", "spring", "autumn", "all-season",
    # Occasion-specific (useful)
    "wedding", "office", "date-night", "party", "beach", "travel"
]

_CORE_CATS_SET = set([c.lower() for c in CORE_CATEGORIES])
