from flask import Flask, render_template, request, jsonify
import sqlite3, os
from datetime import datetime

app = Flask(__name__)
DB = os.path.join(os.path.dirname(__file__), "data.db")

def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS videos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            topic TEXT DEFAULT '',
            comment TEXT DEFAULT '',
            status TEXT DEFAULT 'В очереди',
            created_at TEXT NOT NULL
        )""")

@app.route("/")
def index():
    return render_template("index.html")

@app.get("/api/items")
def items():
    with db() as c:
        rows = c.execute("SELECT * FROM videos ORDER BY id DESC").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/items")
def add_item():
    data = request.get_json(force=True)
    url = (data.get("url") or "").strip()
    topic = (data.get("topic") or "").strip()
    comment = (data.get("comment") or "").strip()
    if not url.startswith(("https://www.tiktok.com/", "https://vm.tiktok.com/", "https://vt.tiktok.com/")):
        return jsonify(error="вставь действительную ссылку на видео TikTok"), 400
    if not comment:
        return jsonify(error="сначала напиши текст комментария"), 400
    with db() as c:
        cur = c.execute(
            "INSERT INTO videos(url, topic, comment, status, created_at) VALUES(?,?,?,?,?)",
            (url, topic, comment, "Готов к проверке", datetime.now().strftime("%d.%m.%Y %H:%M"))
        )
        item_id = cur.lastrowid
    return jsonify(ok=True, id=item_id)

@app.patch("/api/items/<int:item_id>")
def update_item(item_id):
    data = request.get_json(force=True)
    status = data.get("status")
    allowed = {"В очереди", "Готов к проверке", "Опубликован вручную", "Пропущен"}
    if status not in allowed:
        return jsonify(error="неизвестный статус"), 400
    with db() as c:
        c.execute("UPDATE videos SET status=? WHERE id=?", (status, item_id))
    return jsonify(ok=True)

@app.delete("/api/items/<int:item_id>")
def delete_item(item_id):
    with db() as c:
        c.execute("DELETE FROM videos WHERE id=?", (item_id,))
    return jsonify(ok=True)

@app.get("/health")
def health():
    return {"ok": True}

init_db()
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
