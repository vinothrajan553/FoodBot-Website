import os
import json
import sqlite3
from datetime import datetime
from flask import Flask, jsonify, send_from_directory, request
from flask_cors import CORS
from read_docx import read_food_data

app = Flask(__name__)
CORS(app)

# Configuration
FRONTEND_PATH = os.path.join(os.path.dirname(__file__), "..", "frontend")
DOCX_PATH = os.path.join(os.path.dirname(__file__), "foodbot_docs.docx")
DATABASE_PATH = os.path.join(os.path.dirname(__file__), "foodbot.db")

# Initialize database
def init_database():
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Create orders table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id TEXT UNIQUE,
                customer_name TEXT,
                food_item TEXT,
                state TEXT,
                amount TEXT,
                payment_method TEXT,
                delivery_address TEXT,
                phone_number TEXT,
                order_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                status TEXT DEFAULT 'confirmed',
                notes TEXT
            )
        ''')
        
        # Create food_items table for caching
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS food_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                food_name TEXT UNIQUE,
                state TEXT,
                price TEXT,
                description TEXT,
                image_url TEXT,
                category TEXT,
                popularity INTEGER DEFAULT 0
            )
        ''')
        
        # Create states table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS states (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                state_name TEXT UNIQUE,
                total_foods INTEGER DEFAULT 0,
                popularity INTEGER DEFAULT 0
            )
        ''')
        
        conn.commit()
        conn.close()
        print("Database initialized successfully")
        
    except Exception as e:
        print(f"Error initializing database: {e}")

# Load food data from DOCX
def load_food_data():
    try:
        data = read_food_data(DOCX_PATH)
        
        # Connect to database and cache the data
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        for state, foods in data.items():
            # Insert or update state
            cursor.execute('''
                INSERT OR REPLACE INTO states (state_name, total_foods) 
                VALUES (?, ?)
            ''', (state, len(foods)))
            
            # Insert food items
            for food in foods:
                # Generate price based on food name length (just for demo)
                price = f"₹{len(food) * 20 + 30}"
                description = f"Traditional {state} dish - {food}"
                image_url = f"https://source.unsplash.com/200x200/?{food.replace(' ', ',')},food"
                
                cursor.execute('''
                    INSERT OR REPLACE INTO food_items 
                    (food_name, state, price, description, image_url) 
                    VALUES (?, ?, ?, ?, ?)
                ''', (food, state, price, description, image_url))
        
        conn.commit()
        conn.close()
        
        print(f"Loaded {len(data)} states with {sum(len(foods) for foods in data.values())} foods")
        return data
        
    except Exception as e:
        print(f"Error loading food data: {e}")
        # Return fallback data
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
            "Goa": ["Fish Curry Rice", "Pork Vindaloo", "Chicken Cafreal", "Bebinca", "Feni"]
        }

# API Routes
@app.route("/foods")
def get_foods():
    """Get all food data organized by state"""
    data = load_food_data()
    return jsonify(data)

@app.route("/api/foods/<state>")
def get_state_foods(state):
    """Get foods for a specific state"""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT food_name, price, description, image_url 
        FROM food_items 
        WHERE state = ?
        ORDER BY popularity DESC
    ''', (state,))
    
    foods = cursor.fetchall()
    conn.close()
    
    result = [{
        'name': food[0],
        'price': food[1],
        'description': food[2],
        'image': food[3]
    } for food in foods]
    
    return jsonify(result)

@app.route("/api/states")
def get_states():
    """Get all available states"""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    cursor.execute('SELECT state_name, total_foods FROM states ORDER BY state_name')
    states = cursor.fetchall()
    conn.close()
    
    result = [{'name': state[0], 'total_foods': state[1]} for state in states]
    return jsonify(result)

@app.route("/api/order", methods=["POST"])
def create_order():
    """Create a new order"""
    try:
        order_data = request.json
        
        # Validate required fields
        required_fields = ['food', 'state', 'amount', 'payment']
        for field in required_fields:
            if field not in order_data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Generate order ID
        order_id = f"FB{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Insert order
        cursor.execute('''
            INSERT INTO orders 
            (order_id, food_item, state, amount, payment_method, order_time, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            order_id,
            order_data.get('food'),
            order_data.get('state'),
            order_data.get('amount'),
            order_data.get('payment'),
            datetime.now(),
            'confirmed'
        ))
        
        # Update food popularity
        cursor.execute('''
            UPDATE food_items 
            SET popularity = popularity + 1 
            WHERE food_name = ?
        ''', (order_data.get('food'),))
        
        # Update state popularity
        cursor.execute('''
            UPDATE states 
            SET popularity = popularity + 1 
            WHERE state_name = ?
        ''', (order_data.get('state'),))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            "success": True,
            "order_id": order_id,
            "message": "Order created successfully",
            "timestamp": datetime.now().isoformat()
        })
        
    except Exception as e:
        print(f"Error creating order: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/order/<order_id>")
def get_order(order_id):
    """Get order details by order ID"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT order_id, food_item, state, amount, payment_method, 
                   order_time, status, notes
            FROM orders 
            WHERE order_id = ?
        ''', (order_id,))
        
        order = cursor.fetchone()
        conn.close()
        
        if order:
            return jsonify({
                "order_id": order[0],
                "food": order[1],
                "state": order[2],
                "amount": order[3],
                "payment": order[4],
                "order_time": order[5],
                "status": order[6],
                "notes": order[7]
            })
        else:
            return jsonify({"error": "Order not found"}), 404
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/orders/recent")
def get_recent_orders():
    """Get recent orders (last 10)"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT order_id, food_item, state, amount, order_time, status
            FROM orders 
            ORDER BY order_time DESC 
            LIMIT 10
        ''')
        
        orders = cursor.fetchall()
        conn.close()
        
        result = [{
            "order_id": order[0],
            "food": order[1],
            "state": order[2],
            "amount": order[3],
            "order_time": order[4],
            "status": order[5]
        } for order in orders]
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/stats")
def get_statistics():
    """Get system statistics"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Total orders
        cursor.execute("SELECT COUNT(*) FROM orders")
        total_orders = cursor.fetchone()[0]
        
        # Total unique foods
        cursor.execute("SELECT COUNT(DISTINCT food_name) FROM food_items")
        total_foods = cursor.fetchone()[0]
        
        # Total states
        cursor.execute("SELECT COUNT(DISTINCT state_name) FROM states")
        total_states = cursor.fetchone()[0]
        
        # Today's orders
        cursor.execute("SELECT COUNT(*) FROM orders WHERE DATE(order_time) = DATE('now')")
        today_orders = cursor.fetchone()[0]
        
        # Most popular food
        cursor.execute("SELECT food_name FROM food_items ORDER BY popularity DESC LIMIT 1")
        popular_food = cursor.fetchone()
        
        # Most popular state
        cursor.execute("SELECT state_name FROM states ORDER BY popularity DESC LIMIT 1")
        popular_state = cursor.fetchone()
        
        conn.close()
        
        return jsonify({
            "total_orders": total_orders,
            "total_foods": total_foods,
            "total_states": total_states,
            "today_orders": today_orders,
            "popular_food": popular_food[0] if popular_food else "N/A",
            "popular_state": popular_state[0] if popular_state else "N/A"
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Static file serving
@app.route("/")
def index():
    return send_from_directory(FRONTEND_PATH, "index.html")

@app.route("/<path:path>")
def serve_static(path):
    return send_from_directory(FRONTEND_PATH, path)

# Health check endpoint
@app.route("/health")
def health_check():
    return jsonify({"status": "healthy", "timestamp": datetime.now().isoformat()})

if __name__ == "__main__":
    # Initialize database on startup
    init_database()
    
    # Load food data into database
    load_food_data()
    
    print("Food Bot Backend Server Starting...")
    print(f"Frontend path: {FRONTEND_PATH}")
    print(f"Database path: {DATABASE_PATH}")
    print(f"DOCX file path: {DOCX_PATH}")
    print("Server running on http://localhost:5000")
    
    app.run(debug=True, host='0.0.0.0', port=5000)