import google.generativeai as genai
import numpy as np
from typing import List
from config.gemini_client import get_gemini_client

def get_gemini_image_embedding(image_bytes: bytes):
    genai = get_gemini_client()

    result = genai.embed_content(
        model="models/multimodalembedding",
        content={
            "parts": [
                {
                    "inline_data": {
                        "mime_type": "image/jpeg",
                        "data": image_bytes
                    }
                }
            ]
        }
    )

    return result["embedding"]


def fake_image_embedding(seed: str = None, dim: int = 1024) -> List[float]:
    """Generate a fake normalized embedding vector for testing.
    
    Args:
        seed: A seed for the random number generator (can be string or number)
        dim: Dimensionality of the embedding vector
        
    Returns:
        List of floats representing a normalized random embedding
    """
    # Convert seed to a hash value if it's a string
    if seed is not None and not isinstance(seed, (int, float)):
        # Create a numeric seed from the string
        seed = abs(hash(seed)) % (10**8)
        
    # Set the random seed if provided
    if seed is not None:
        np.random.seed(int(seed))
    
    # Generate random vector and normalize
    vec = np.random.rand(dim).astype(np.float32)
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    
    return vec.tolist()
