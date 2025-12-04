from flask import Flask, render_template, request, jsonify
from transformers import pipeline
from datetime import datetime, timedelta
import random

app = Flask(__name__)

# --- Load a smaller summarization model once (CPU-friendly) ---
# This may still take a few seconds at startup but won't block per-request.
summarizer = pipeline("summarization", model="sshleifer/distilbart-cnn-12-6")

# Helpful study tips
TIPS = [
    "Use the Pomodoro technique for better concentration (25min work / 5min break).",
    "Take short breaks and hydrate — your brain needs rest.",
    "Review the day's topics before sleeping for better retention.",
    "Teach the topic to yourself out loud — it helps memory.",
    "Start with difficult topics when you're freshest."
]

@app.route('/')
def home():
    return render_template('index.html')


# -----------------------------
# Timetable generator (improved)
# -----------------------------
@app.route('/generate_timetable', methods=['POST'])
def generate_timetable():
    data = request.get_json() or {}
    subject = data.get("subject", "").strip()
    topics_raw = data.get("topics", "").strip()
    exam_date_str = data.get("exam_date", "").strip()

    # Start/end time (optional)
    start_time_str = data.get("start_time") or "09:00"
    end_time_str = data.get("end_time") or "17:00"

    # Basic validation
    if not subject or not topics_raw or not exam_date_str:
        return jsonify({"error": "Please provide subject, topics and exam date."}), 400

    try:
        topics = [t.strip() for t in topics_raw.split(",") if t.strip()]
        exam_date = datetime.strptime(exam_date_str, "%Y-%m-%d")
    except Exception:
        return jsonify({"error": "Invalid input format."}), 400

    today = datetime.today()
    days_left = (exam_date - today).days
    if days_left < 1:
        return jsonify({"error": "Exam date must be in the future."}), 400

    # Parse times safely
    try:
        start_hour, start_minute = map(int, start_time_str.split(":"))
        end_hour, end_minute = map(int, end_time_str.split(":"))
    except Exception:
        start_hour, start_minute = 9, 0
        end_hour, end_minute = 17, 0

    # Build timetable text
    timetable_lines = []
    timetable_lines.append(f"📘 Timetable for {subject} (Exam Date: {exam_date.date()})\n")

    # Ceil division to distribute topics evenly across days_left
    topics_per_day = max(1, -(-len(topics) // days_left))

    idx = 0
    current_day = today
    while idx < len(topics):
        day_topics = topics[idx: idx + topics_per_day]
        timetable_lines.append(f"{current_day.strftime('%A')} ({current_day.date()}):")

        # start time for this day
        current_time = datetime.combine(current_day.date(), datetime.min.time()).replace(hour=start_hour, minute=start_minute)
        day_end_time = datetime.combine(current_day.date(), datetime.min.time()).replace(hour=end_hour, minute=end_minute)

        for t in day_topics:
            # study block 50 min, then 10 min break
            study_end = current_time + timedelta(minutes=50)
            if study_end > day_end_time:
                study_end = day_end_time

            timetable_lines.append(f"  - {t} [{current_time.strftime('%H:%M')} - {study_end.strftime('%H:%M')}]")

            # advance time (study_end + break)
            current_time = study_end + timedelta(minutes=10)
            if current_time >= day_end_time:
                break

        timetable_lines.append("")  # blank line between days
        idx += topics_per_day
        current_day += timedelta(days=1)

    timetable_text = "\n".join(timetable_lines).strip()

    # pick a random tip
    tip = random.choice(TIPS)

    return jsonify({"timetable": timetable_text, "tip": tip})


# -----------------------------
# Notes Summarizer
# -----------------------------
@app.route('/summarize_notes', methods=['POST'])
def summarize_notes():
    data = request.get_json() or {}
    notes = (data.get("notes") or "").strip()

    if not notes:
        return jsonify({"error": "Please enter some notes to summarize."}), 400

    try:
        # truncate long input to avoid model issues
        notes_for_model = notes[:3000]

        summary_obj = summarizer(notes_for_model, max_length=120, min_length=30, do_sample=False)
        summary_text = summary_obj[0].get('summary_text', '').strip()

        quiz = (
            "\n\n📝 Quick Quiz:\n"
            "1. What is the main concept?\n"
            "2. Why is it important?\n"
            "3. Mention one key takeaway."
        )

        completion_msg = "🎉 Yay! Your notes are summarized—study smart and learn easily!"

        return jsonify({"summary": f"Summary:\n{summary_text}{quiz}", "message": completion_msg})

    except Exception:
        return jsonify({"error": "Failed to summarize. Please try again."}), 500


if __name__ == "__main__":
    app.run(debug=True)
