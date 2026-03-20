# 🍽️ FoodBot - Regional Food Ordering System

FoodBot is a full-stack web application that allows users to explore and order traditional regional dishes from across India. It features an interactive chatbot-like interface for a seamless ordering experience.

## ✨ Features

- **🌍 Regional Selection**: Browse traditional dishes sorted by Indian states.
- **🍽️ Food Discovery**: Explore authentic recipes and regional specialties.
- **💬 Interactive Chat Interface**: Conversational flow for selecting food and placing orders.
- **💳 Multiple Payment Options**: Supports various payment methods including COD, UPI, and Cards.
- **📋 Order History**: Track your recent orders locally.
- **📑 DOCX Integration**: Automatically loads and caches food data from a document file.
- **📊 System Stats**: Real-time statistics on orders, states, and popular dishes.

## 🚀 Tech Stack

- **Frontend**: HTML5, CSS3 (Modern Glassmorphism Design), JavaScript (ES6+)
- **Backend**: Python, Flask, Flask-CORS
- **Database**: SQLite3
- **Data Source**: Python-Docx (for reading state-wise food information)

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.8 or higher
- Pip (Python package manager)

### Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. (Optional) Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the Flask server:
   ```bash
   python app.py
   ```
   The backend will run on `http://localhost:5000`.

### Frontend Setup
1. Simply open `frontend/index.html` in your web browser.
2. Alternatively, use a VS Code extension like "Live Server" for a better experience.

## 📁 Project Structure

```text
foodbot/
├── backend/
│   ├── app.py              # Main Flask application
│   ├── read_docx.py        # Utility to parse food data from DOCX
│   ├── foodbot_docs.docx   # Source document for food data
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main HTML structure
│   ├── style.css           # Modern UI styling
│   └── script.js           # Core frontend logic
└── .gitignore              # Files to ignore in Git
```

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).

## 🎥 Demo Video
Click here to watch the demo:
https://drive.google.com/file/d/1Jmd6efdER0sW_2fk3h468u93DB-08hMN/view?usp=sharing
