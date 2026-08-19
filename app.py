import json
import os
import uuid
from datetime import datetime
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)
DATA_FILE = os.path.join(os.path.dirname(__file__), 'data.json')

DEFAULT_CATEGORIES = [
    "Makan",
    "Transport",
    "Belanja",
    "Tagihan",
    "Hiburan",
    "Kesehatan",
    "Lainnya"
]

DEFAULT_DATA = {
    "transactions": [],
    "budgets": {cat: 0 for cat in DEFAULT_CATEGORIES}
}

def load_data():
    if not os.path.exists(DATA_FILE):
        save_data(DEFAULT_DATA)
        return DEFAULT_DATA
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            # Ensure defaults
            if "transactions" not in data:
                data["transactions"] = []
            if "budgets" not in data:
                data["budgets"] = {}
            for cat in DEFAULT_CATEGORIES:
                if cat not in data["budgets"]:
                    data["budgets"][cat] = 0
            return data
    except (json.JSONDecodeError, OSError):
        return DEFAULT_DATA

def save_data(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/categories', methods=['GET'])
def get_categories():
    return jsonify({"categories": DEFAULT_CATEGORIES})

@app.route('/api/transactions', methods=['GET'])
def get_transactions():
    data = load_data()
    month_filter = request.args.get('month') # YYYY-MM
    transactions = data.get("transactions", [])
    
    if month_filter:
        filtered = []
        for t in transactions:
            if t.get("date", "").startswith(month_filter):
                filtered.append(t)
        transactions = filtered
        
    # Sort transactions by date descending, then created_at descending
    transactions.sort(key=lambda x: (x.get('date', ''), x.get('created_at', '')), reverse=True)
    return jsonify({"transactions": transactions})

@app.route('/api/transactions', methods=['POST'])
def add_transaction():
    req = request.get_json() or {}
    
    tx_type = req.get('type') # 'income' or 'expense'
    amount = req.get('amount')
    category = req.get('category', 'Lainnya')
    date_str = req.get('date')
    note = req.get('note', '').strip()

    if tx_type not in ['income', 'expense']:
        return jsonify({"error": "Tipe transaksi harus 'income' atau 'expense'"}), 400

    try:
        amount = float(amount)
        if amount <= 0:
            return jsonify({"error": "Jumlah transaksi harus lebih besar dari 0"}), 400
    except (ValueError, TypeError):
        return jsonify({"error": "Jumlah transaksi tidak valid"}), 400

    if not date_str:
        date_str = datetime.now().strftime('%Y-%m-%d')
    else:
        try:
            datetime.strptime(date_str, '%Y-%m-%d')
        except ValueError:
            return jsonify({"error": "Format tanggal harus YYYY-MM-DD"}), 400

    data = load_data()
    new_tx = {
        "id": str(uuid.uuid4()),
        "type": tx_type,
        "amount": amount,
        "category": category if tx_type == 'expense' else 'Pemasukan',
        "date": date_str,
        "note": note,
        "created_at": datetime.now().isoformat()
    }
    
    data["transactions"].append(new_tx)
    save_data(data)

    return jsonify({"message": "Transaksi berhasil ditambahkan", "transaction": new_tx}), 201

@app.route('/api/transactions/<tx_id>', methods=['DELETE'])
def delete_transaction(tx_id):
    data = load_data()
    initial_len = len(data["transactions"])
    data["transactions"] = [t for t in data["transactions"] if t.get("id") != tx_id]
    
    if len(data["transactions"]) == initial_len:
        return jsonify({"error": "Transaksi tidak ditemukan"}), 404
        
    save_data(data)
    return jsonify({"message": "Transaksi berhasil dihapus"})

@app.route('/api/budgets', methods=['GET'])
def get_budgets():
    data = load_data()
    return jsonify({"budgets": data.get("budgets", {})})

@app.route('/api/budgets', methods=['POST'])
def update_budgets():
    req = request.get_json() or {}
    budgets_update = req.get('budgets', {})
    
    data = load_data()
    for cat, val in budgets_update.items():
        try:
            val_num = float(val)
            if val_num >= 0:
                data["budgets"][cat] = val_num
        except (ValueError, TypeError):
            continue
            
    save_data(data)
    return jsonify({"message": "Limit budget berhasil diperbarui", "budgets": data["budgets"]})

@app.route('/api/summary', methods=['GET'])
def get_summary():
    month_filter = request.args.get('month') # YYYY-MM
    if not month_filter:
        month_filter = datetime.now().strftime('%Y-%m')

    data = load_data()
    transactions = data.get("transactions", [])
    budgets = data.get("budgets", {})

    total_income = 0.0
    total_expense = 0.0
    category_expenses = {cat: 0.0 for cat in DEFAULT_CATEGORIES}

    for t in transactions:
        t_date = t.get("date", "")
        if t_date.startswith(month_filter):
            amt = float(t.get("amount", 0))
            if t.get("type") == "income":
                total_income += amt
            elif t.get("type") == "expense":
                total_expense += amt
                cat = t.get("category", "Lainnya")
                if cat in category_expenses:
                    category_expenses[cat] += amt
                else:
                    category_expenses[cat] = category_expenses.get(cat, 0.0) + amt

    budget_status = {}
    for cat in DEFAULT_CATEGORIES:
        limit = float(budgets.get(cat, 0))
        spent = category_expenses.get(cat, 0.0)
        remaining = limit - spent
        percentage = (spent / limit * 100) if limit > 0 else 0
        budget_status[cat] = {
            "limit": limit,
            "spent": spent,
            "remaining": remaining,
            "is_exceeded": limit > 0 and spent > limit,
            "percentage": round(percentage, 1)
        }

    return jsonify({
        "month": month_filter,
        "total_income": total_income,
        "total_expense": total_expense,
        "balance": total_income - total_expense,
        "category_expenses": category_expenses,
        "budget_status": budget_status
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
