# items/build_item.py
from database.read_ops import fetch_wardrobe_row
from database.write_ops import store_item_metadata_in_supabase
from core.sample_data import wardrobe_df
from core.utils import download_image_bytes
from mapping.category_mapping import map_to_core_categories
from vision.attribute_extraction import extract_clothing_attributes
from embeddings.image_embeddings import get_gemini_image_embedding, fake_image_embedding
import numpy as np
from config.settings import USE_SUPABASE

def _normalize_arr(arr):
    a = np.array(arr, dtype=np.float32)
    n = np.linalg.norm(a)
    if n == 0:
        return a
    return (a / n).tolist()

def build_clothing_item_object(row, persist=True, upsert_embedding=False):
    """
    Build a clothing item dict with keys:
     - id, type, color, pattern, formality, embedding (list), attributes (dict), categories (list), base_info
    """
    item_id = row.get('id')
    existing_row = fetch_wardrobe_row(item_id) if USE_SUPABASE else None

    if existing_row:
        stored_attrs = existing_row.get('attributes')
        stored_cats = existing_row.get('categories') or existing_row.get('category_tags')
        stored_emb = existing_row.get('embedding')
        if stored_attrs and stored_cats:
            emb = stored_emb if stored_emb is not None else fake_image_embedding(item_id).tolist()
            emb_norm = _normalize_arr(emb)
            return {
                "id": item_id,
                "type": row.get("type") or stored_attrs.get("category"),
                "color": stored_attrs.get("color") if isinstance(stored_attrs, dict) else row.get("color"),
                "pattern": stored_attrs.get("pattern") if isinstance(stored_attrs, dict) else row.get("pattern"),
                "formality": row.get("formality", 2),
                "attributes": stored_attrs,
                "categories": stored_cats,
                "base_info": row
            }
            # Add embedding if not present
            if 'embedding' not in item and 'image_url' in row:
                try:
                    # Use the item's ID as a seed for consistent fake embeddings
                    item_id = str(row.get("id", "")) or str(hash(str(row)))
                    emb_arr = fake_image_embedding(seed=item_id)
                    item['embedding'] = emb_arr
                except Exception as e:
                    print(f"Error generating embedding: {e}")
                    # Fall back to a random embedding without a specific seed
                    item['embedding'] = fake_image_embedding()
            else:
                item['embedding'] = emb_norm
            return item

    image_source = row.get("image_url") or row.get("image_path") or row.get("image")
    if image_source is None:
        emb_arr = fake_image_embedding(row.get("id", "seed"))
        attributes = {
            "category": row.get("type", ""),
            "color": row.get("color", ""),
            "material": "",
            "pattern": row.get("pattern", ""),
            "style": row.get("vibe", [""])[0] if row.get("vibe") else "",
            "season": row.get("season", ["all"])[0] if row.get("season") else "all"
        }
        categories = map_to_core_categories(attributes)
        if persist and USE_SUPABASE:
            store_item_metadata_in_supabase(item_id, attributes=attributes, categories=categories, embedding=(emb_arr.tolist() if upsert_embedding else None), upsert_embedding=upsert_embedding)
        return {
            "id": item_id,
            "type": row.get("type"),
            "color": row.get("color"),
            "pattern": row.get("pattern"),
            "formality": row.get("formality", 2),
            "embedding": _normalize_arr(emb_arr),
            "attributes": attributes,
            "categories": categories,
            "base_info": row
        }

    try:
        image_bytes = download_image_bytes(image_source)
    except Exception as e:
        print(f"Warning: failed to download image for {item_id}: {e}")
        emb_arr = fake_image_embedding(item_id)
        attributes = {"category": row.get("type", ""), "color": row.get("color", ""), "pattern": row.get("pattern", ""), "style": "", "material": "", "season": "all"}
        categories = map_to_core_categories(attributes)
        if persist and USE_SUPABASE:
            store_item_metadata_in_supabase(item_id, attributes=attributes, categories=categories, embedding=(emb_arr.tolist() if upsert_embedding else None), upsert_embedding=upsert_embedding)
        return {
            "id": item_id,
            "type": row.get("type"),
            "color": row.get("color"),
            "pattern": row.get("pattern"),
            "formality": row.get("formality", 2),
            "embedding": _normalize_arr(emb_arr),
            "attributes": attributes,
            "categories": categories,
            "base_info": row
        }

    # Compute embedding and attributes using vision/embeddings
    emb = get_gemini_image_embedding(image_bytes)
    try:
        attributes = extract_clothing_attributes(image_bytes)
    except Exception as e:
        print(f"Warning: attribute extraction failed for {item_id}: {e}")
        attributes = {"category": row.get("type", ""), "color": row.get("color", ""), "pattern": row.get("pattern", ""), "style": "", "material": "", "season": "all"}

    categories = map_to_core_categories(attributes)

    if persist and USE_SUPABASE:
        try:
            store_item_metadata_in_supabase(item_id, attributes=attributes, categories=categories, embedding=(emb.tolist() if upsert_embedding else None), upsert_embedding=upsert_embedding)
        except Exception as e:
            print(f"Warning: failed to store metadata for {item_id}: {e}")

    return {
        "id": item_id,
        "type": row.get("type"),
        "color": attributes.get("color") or row.get("color"),
        "pattern": attributes.get("pattern") or row.get("pattern"),
        "formality": row.get("formality", 2),
        "embedding": _normalize_arr(emb),
        "attributes": attributes,
        "categories": categories,
        "base_info": row
    }
