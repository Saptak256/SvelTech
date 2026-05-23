# mapping/category_mapping.py
from core.constants import _CORE_CATS_SET

def map_to_core_categories(attributes):
    """
    Map extracted attributes to nearest core categories.
    Returns a list of category strings (lowercase, deduplicated).
    """
    if not attributes or not isinstance(attributes, dict):
        return []

    out = set()
    # check category field directly
    cat = attributes.get("category", "") or attributes.get("type", "")
    if cat:
        for token in str(cat).lower().split():
            if token in _CORE_CATS_SET:
                out.add(token)
        if str(cat).lower() in _CORE_CATS_SET:
            out.add(str(cat).lower())

    # pattern
    pattern = attributes.get("pattern", "")
    if pattern:
        for p in str(pattern).lower().split():
            if p in _CORE_CATS_SET:
                out.add(p)

    # style / vibe
    style = attributes.get("style", "")
    if style:
        for s in str(style).lower().replace("/", " ").split():
            if s in _CORE_CATS_SET:
                out.add(s)

    # material
    material = attributes.get("material", "")
    if material:
        for m in str(material).lower().split():
            if m in _CORE_CATS_SET:
                out.add(m)

    # season
    season = attributes.get("season", "")
    if season:
        for s in str(season).lower().split():
            if s in _CORE_CATS_SET:
                out.add(s)

    # description fallback
    desc = attributes.get("description", "") or attributes.get("notes", "") or ""
    for token in str(desc).lower().split():
        token = token.strip(",.()")
        if token in _CORE_CATS_SET:
            out.add(token)

    main_cat = (attributes.get("category") or "").lower()
    if main_cat and main_cat not in out and main_cat in _CORE_CATS_SET:
        out.add(main_cat)

    return sorted(list(out))
