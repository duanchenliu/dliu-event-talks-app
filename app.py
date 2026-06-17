import re
import time
import requests
import feedparser
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Feed URL
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 300  # 5 minutes in seconds

def clean_html(html_content):
    """Clean and standardise HTML content from feed."""
    if not html_content:
        return ""
    # Standardise whitespace and newlines
    html_content = re.sub(r'\s+', ' ', html_content).strip()
    return html_content

def fetch_and_parse_feed():
    """Fetches the Atom feed and parses it into individual updates."""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        if response.status_code != 200:
            return None, f"Failed to fetch feed: HTTP {response.status_code}"
        
        feed = feedparser.parse(response.content)
        if not feed.entries:
            return [], None
            
        all_updates = []
        update_counter = 0
        
        for entry in feed.entries:
            date_str = entry.get('title', '')
            link = entry.get('link', '')
            entry_id = entry.get('id', '')
            raw_date = entry.get('updated', '')
            summary = entry.get('summary', '')
            
            # Split summary by <h3> tags
            parts = re.split(r'<h3>(.*?)</h3>', summary, flags=re.DOTALL)
            
            if len(parts) > 1:
                for i in range(1, len(parts), 2):
                    heading = parts[i].strip()
                    content = parts[i+1].strip() if i+1 < len(parts) else ""
                    
                    update_counter += 1
                    all_updates.append({
                        "id": f"{entry_id}-{update_counter}",
                        "type": heading,
                        "description": clean_html(content),
                        "date": date_str,
                        "raw_date": raw_date,
                        "link": link
                    })
            else:
                # Fallback if no <h3> tags
                update_counter += 1
                all_updates.append({
                    "id": f"{entry_id}-{update_counter}",
                    "type": "Update",
                    "description": clean_html(summary),
                    "date": date_str,
                    "raw_date": raw_date,
                    "link": link
                })
                
        return all_updates, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    # Check query param for forcing refresh
    import flask
    force_refresh = flask.request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    if force_refresh or not cache["data"] or (current_time - cache["last_fetched"] > CACHE_DURATION):
        data, error = fetch_and_parse_feed()
        if error:
            # If we have cached data, return it instead of erroring, but indicate it is stale
            if cache["data"]:
                return jsonify({
                    "updates": cache["data"],
                    "stale": True,
                    "warning": f"Could not refresh: {error}. Serving cached data."
                })
            return jsonify({"error": error}), 500
        
        cache["data"] = data
        cache["last_fetched"] = current_time
        
    return jsonify({
        "updates": cache["data"],
        "stale": False,
        "last_updated": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(cache["last_fetched"]))
    })

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
