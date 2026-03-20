from docx import Document # type: ignore
import re

def read_food_data(path):
    """
    Read food data from a DOCX file with state-wise food listings.
    
    Expected format in DOCX:
    State Name:
    - Food Item 1
    - Food Item 2
    - Food Item 3
    
    Or:
    State Name
    • Food Item 1
    • Food Item 2
    
    Or any other similar format.
    """
    try:
        print(f"Reading DOCX file: {path}")
        
        doc = Document(path)
        data = {}
        current_state = None
        
        for para in doc.paragraphs:
            text = para.text.strip()
            
            if not text:
                continue
            
            # Debug: Print paragraph text
            # print(f"Processing: '{text}'")
            
            # Check if this is a state name
            # State names usually end with colon, or are followed by food items
            if (':' in text or 
                len(text) < 50 and not text.startswith(('-', '*', '•', '□', '■', '○', '◦'))):
                
                # Clean state name
                state_name = text.replace(':', '').strip()
                
                # Additional cleaning for common patterns
                state_name = re.sub(r'^\d+[\.\)]?\s*', '', state_name)  # Remove numbers
                state_name = re.sub(r'\s+', ' ', state_name)  # Normalize spaces
                
                # Check if it's likely a state name (not a food item)
                if (len(state_name.split()) <= 3 and 
                    state_name not in ['and', 'or', 'with', 'served']):
                    
                    current_state = state_name
                    data[current_state] = []
                    # print(f"Found state: {current_state}")
                    continue
            
            # If we have a current state, check for food items
            if current_state:
                # Clean the text
                cleaned_text = text.strip()
                
                # Remove bullet points, numbers, etc.
                cleaned_text = re.sub(r'^[•\-*□■○◦]\s*', '', cleaned_text)  # Bullet points
                cleaned_text = re.sub(r'^\d+[\.\)]?\s*', '', cleaned_text)  # Numbers
                
                # Additional cleaning
                cleaned_text = re.sub(r'^\s*-\s*', '', cleaned_text)  # Dashes
                cleaned_text = cleaned_text.strip()
                
                # Check if it's a food item (not empty and reasonable length)
                if cleaned_text and 2 <= len(cleaned_text) <= 100:
                    # Split if multiple foods in one line
                    foods = re.split(r'[,;]|\s+and\s+', cleaned_text)
                    
                    for food in foods:
                        food = food.strip()
                        if food and food not in ['', 'and', 'or', 'with']:
                            data[current_state].append(food)
                            # print(f"  Added food: {food}")
        
        # Post-process: Clean up states and foods
        cleaned_data = {}
        for state, foods in data.items():
            # Clean state name further
            clean_state = state.strip()
            if not clean_state:
                continue
            
            # Clean food list
            clean_foods = []
            for food in foods:
                clean_food = food.strip()
                if (clean_food and 
                    len(clean_food) > 1 and 
                    clean_food.lower() not in ['', 'na', 'n/a', 'none']):
                    clean_foods.append(clean_food)
            
            # Only add state if it has foods
            if clean_foods:
                cleaned_data[clean_state] = clean_foods
        
        # Debug: Print summary
        print(f"Extracted {len(cleaned_data)} states:")
        for state, foods in cleaned_data.items():
            print(f"  {state}: {len(foods)} foods")
        
        # If no data was extracted, provide fallback
        if not cleaned_data:
            print("No data extracted from DOCX, using fallback data")
            cleaned_data = get_fallback_data()
        
        return cleaned_data
        
    except Exception as e:
        print(f"Error reading DOCX file: {e}")
        return get_fallback_data()

def get_fallback_data():
    """Return fallback data in case DOCX reading fails"""
    return {
        "Bihar": ["Litti Chokha", "Sattu Paratha", "Khaja", "Dal Pitha", "Chana Ghugni"],
        "Tamil Nadu": ["Dosa", "Idli", "Pongal", "Chettinad Chicken", "Sambar Rice"],
        "Maharashtra": ["Vada Pav", "Pav Bhaji", "Misal Pav", "Puran Poli", "Shrikhand"],
        "Punjab": ["Butter Chicken", "Sarson ka Saag", "Makki di Roti", "Paneer Tikka", "Chole Bhature"],
        "West Bengal": ["Roshogolla", "Macher Jhol", "Shorshe Ilish", "Misti Doi", "Kathi Roll"],
        "Kerala": ["Appam", "Puttu", "Karimeen Pollichathu", "Sadya", "Banana Chips"],
        "Rajasthan": ["Dal Baati Churma", "Gatte ki Sabzi", "Laal Maas", "Mirchi Vada", "Ghevar"],
        "Gujarat": ["Dhokla", "Khandvi", "Thepla", "Undhiyu", "Fafda Jalebi"],
        "Kashmir": ["Rogan Josh", "Gushtaba", "Yakhni", "Modur Pulav", "Kahwa"],
        "Goa": ["Fish Curry Rice", "Pork Vindaloo", "Chicken Cafreal", "Bebinca", "Feni"],
        "Andhra Pradesh": ["Hyderabadi Biryani", "Pesarattu", "Gongura Chicken", "Pootharekulu", "Andhra Chicken Curry"],
        "Karnataka": ["Bisi Bele Bath", "Mysore Pak", "Rava Idli", "Neer Dosa", "Mangalorean Fish Curry"],
        "Odisha": ["Pakhala Bhata", "Chhena Poda", "Dalma", "Rasagolla", "Chungdi Malai"],
        "Assam": ["Aloo Pitika", "Masor Tenga", "Pitha", "Khaar", "Assamese Fish Curry"],
        "Uttar Pradesh": ["Tunday Kabab", "Bedmi Puri", "Banarasi Paan", "Chaat", "Galouti Kabab"],
        "Madhya Pradesh": ["Poha", "Bhutte ka Kees", "Dal Bafla", "Rogan Josh", "Jalebi"],
        "Haryana": ["Bajra Khichdi", "Kachri ki Sabzi", "Singri ki Sabzi", "Hara Dhania Cholia", "Mixed Dal"],
        "Himachal Pradesh": ["Siddu", "Babru", "Aktori", "Chha Gosht", "Dham"],
        "Uttarakhand": ["Kafuli", "Bhatt ki Churkani", "Chainsoo", "Gahat ki Dal", "Arsa"],
        "Sikkim": ["Momos", "Thukpa", "Gundruk", "Sinki", "Phagshapa"]
    }

# Test function
if __name__ == "__main__":
    # Test the function
    import os
    docx_file = os.path.join(os.path.dirname(__file__), "foodbot_docs.docx")
    data = read_food_data(docx_file)
    
    print("\n" + "="*50)
    print("EXTRACTED FOOD DATA SUMMARY")
    print("="*50)
    
    total_states = len(data)
    total_foods = sum(len(foods) for foods in data.values())
    
    print(f"\nTotal States: {total_states}")
    print(f"Total Foods: {total_foods}\n")
    
    # Print first few states and foods
    for i, (state, foods) in enumerate(data.items()):
        if i < 5:  # Show only first 5 states
            print(f"{state}:")
            for food in foods[:5]:  # Show only first 5 foods per state
                print(f"  - {food}")
            if len(foods) > 5:
                print(f"  ... and {len(foods) - 5} more")
            print()