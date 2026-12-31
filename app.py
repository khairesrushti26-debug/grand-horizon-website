import os
import sqlite3
from datetime import datetime
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "bookings.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                guest_name TEXT NOT NULL,
                email TEXT NOT NULL,
                room_type TEXT NOT NULL,
                check_in TEXT NOT NULL,
                check_out TEXT NOT NULL,
                guests TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


init_db()


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/admin")
def admin():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM bookings ORDER BY id DESC").fetchall()
    return render_template("admin.html", bookings=rows)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"ok": True, "service": "Grand Horizon Hotel Backend (Flask + SQLite)"})


@app.route("/api/bookings", methods=["GET", "POST", "OPTIONS"])
def bookings_route():
    if request.method == "OPTIONS":
        return ("", 204)

    if request.method == "GET":
        with get_db() as conn:
            rows = conn.execute("SELECT * FROM bookings ORDER BY id DESC").fetchall()
        return jsonify([dict(r) for r in rows])

    data = request.get_json(silent=True) or {}
    guest_name = (data.get("guest_name") or "").strip()
    email = (data.get("email") or "").strip()
    room_type = (data.get("room_type") or "").strip()
    check_in = (data.get("check_in") or "").strip()
    check_out = (data.get("check_out") or "").strip()
    guests = (data.get("guests") or "").strip()

    if not all([guest_name, email, room_type, check_in, check_out, guests]):
        return jsonify({"error": "All reservation fields are required."}), 400

    created_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO bookings (guest_name, email, room_type, check_in, check_out, guests, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (guest_name, email, room_type, check_in, check_out, guests, created_at),
        )
        conn.commit()
        new_id = cur.lastrowid

    return jsonify(
        {
            "id": new_id,
            "message": f"Reservation confirmed for {guest_name} ({room_type}, Ref #{new_id}).",
        }
    ), 201


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
