# vision/attribute_extraction.py
import base64
import json
from config.settings import USE_GEMINI
try:
    import google.generativeai as genai
except Exception:
    genai = None

def extract_clothing_attributes(image_bytes):
    """
    Attempt to extract attributes via Gemini Vision. Fallback to a heuristic sample.
    Returns a dict:
    {
        "category": "",
        "color": "",
        "material": "",
        "pattern": "",
        "style": "",
        "season": ""
    }
    """
    if not USE_GEMINI or genai is None:
        h = hash(image_bytes) % 5
        cats = ["shirt","jeans","blazer","tshirt","chinos"]
        colors = ["white","indigo","navy","black","beige"]
        return {
            "category": cats[h],
            "color": colors[h],
            "material": "",
            "pattern": "solid",
            "style": "casual",
            "season": "all"
        }

    b64_img = base64.b64encode(image_bytes).decode("utf-8")
    model = genai.GenerativeModel("gemini-1.5-pro")
    prompt = """
You are a fashion tagging engine. Extract clothing attributes from this image.
Return STRICT JSON in this format:
{
    "category": "",
    "color": "",
    "material": "",
    "pattern": "",
    "style": "",
    "season": ""
}
Do NOT include any text outside JSON.
"""
    response = model.generate_content([prompt, {"mime_type": "image/jpeg", "data": b64_img}])
    try:
        parsed = json.loads(response.text)
    except Exception:
        txt = response.text
        start = txt.find("{")
        end = txt.rfind("}")
        if start != -1 and end != -1:
            parsed = json.loads(txt[start:end+1])
        else:
            raise
    return parsed
