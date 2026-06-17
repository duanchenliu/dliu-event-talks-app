# BigQuery Pulse 📊✨

**BigQuery Pulse** is a premium, real-time release notes dashboard and social curator for Google Cloud BigQuery. It fetches official BigQuery release notes, parses them into granular update cards (features, issues, changes), and provides an interactive social composer to draft, format, and share updates directly to X (Twitter).

---

## 🚀 Key Features

*   **Granular Parsing**: Splitting grouped feed items by their subheadings (`<h3>Feature</h3>`, `<h3>Issue</h3>`, etc.) so you can read and tweet about specific features or bug announcements individually.
*   **Dynamic Interactive Stats**: Live counts showing the total number of features, issues, and changed items currently loaded.
*   **Instant Query Filters**: Search release notes by keyword, or filter by specific types (e.g., Features only) and date ranges (7 days, 30 days, 90 days).
*   **Integrated Tweet Drafter**: 
    *   Select multiple updates to compile a summarized tweet automatically.
    *   Choose between formatting templates (Bullet List, Excited Tech Announcement, or Official GCP Style).
    *   Track character lengths live with standard 280-char limits.
    *   Preview updates in a custom mock Twitter card before posting.
*   **Staged API Caching**: Avoids hitting GCP servers on every request by caching parsed results in-memory for 5 minutes, with manual force-refresh options on demand.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, requests, feedparser (XML Atom parsing)
*   **Frontend**: Plain HTML5 (Semantic Structure), Vanilla CSS (Custom dark theme, Glassmorphism, animations, responsive design), Vanilla Javascript (State management & social compiler)
*   **Icons**: Lucide Icons

---

## 📂 Project Structure

```text
├── app.py                 # Flask server (routes, parsing, caching)
├── templates/
│   └── index.html         # Main dashboard layout template
├── static/
│   ├── css/
│   │   └── style.css      # Custom styling sheets
│   └── js/
│   │   └── app.js         # Client-side interface logic
├── .gitignore             # Git exclusion guidelines
└── README.md              # Project documentation
```

---

## 🏃‍♂️ Running Locally

### 1. Prerequisites
Ensure you have Python 3.10+ installed.

### 2. Setup virtual environment and dependencies
```bash
# Clone the repository
git clone git@github.com:duanchenliu/dliu-event-talks-app.git
cd dliu-event-talks-app

# Create a virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install Flask requests feedparser
```

### 3. Run the application
```bash
python app.py
```
Open **[http://127.0.0.1:5000](http://127.0.0.1:5000)** in your browser.

---

## 🤝 License
Made as a dashboard helper for Google Cloud Release notes feeds. All rights and content feed updates belong to the Google Cloud documentation team.
