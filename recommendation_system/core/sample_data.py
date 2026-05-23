# core/sample_data.py
import pandas as pd

sample_items = [
    {'id':'item_001','type':'shirt','image_path':None,'image_url':None,'color':'white','pattern':'solid','season':['summer','all'],'formality':2,'vibe':['minimal']},
    {'id':'item_002','type':'jeans','image_path':None,'image_url':None,'color':'indigo','pattern':'solid','season':['all'],'formality':2,'vibe':['casual']},
    {'id':'item_003','type':'blazer','image_path':None,'image_url':None,'color':'navy','pattern':'solid','season':['all'],'formality':4,'vibe':['formal']},
    {'id':'item_004','type':'tshirt','image_path':None,'image_url':None,'color':'black','pattern':'graphic','season':['summer','all'],'formality':1,'vibe':['streetwear']},
    {'id':'item_005','type':'chinos','image_path':None,'image_url':None,'color':'beige','pattern':'solid','season':['summer','all'],'formality':3,'vibe':['smart-casual']},
]
wardrobe_df = pd.DataFrame(sample_items)
