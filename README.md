# BigQuery Release Notes Dashboard

A modern, glassmorphic web application built with Python Flask, HTML, CSS, and JavaScript. It aggregates the Google Cloud BigQuery Release Notes feed, allows real-time filtering, categorization, and search, and integrates with Twitter/X so you can quickly tweet about any release or custom selection.

## Features

- 🔄 **Real-Time Synchronization**: Pulls the official XML release notes feed from Google Cloud with a loading state spinner.
- 🏷️ **Automatic Categorization**: Automatically tags updates as *GA (General Availability)*, *Preview*, *SQL & Query*, *Security*, *Performance*, *Storage*, or *Pricing* using text parsing algorithms.
- 🔍 **Interactive Filters**: Instant filtering by tags and a responsive search bar to find key features instantly.
- 📊 **Quick Metrics**: Displays overall counts for GA, Preview, and other updates.
- 🦹 **Select & Tweet**: Allows highlighting any text snippet inside a release note card. A floating button will pop up, enabling you to compose a tweet with that specific snippet.
- ✍️ **Tweet Composer**: A custom modal that models a Twitter/X post mockup. It includes a character counter (max 280) and auto-generates links back to Google Cloud documentation.

## Getting Started

### Prerequisites

- Python 3.8 or higher

### Installation

1. Clone or navigate to the project directory.
2. Initialize virtual environment:
   ```bash
   python -m venv venv
   ```
3. Activate the virtual environment:
   - **Windows (PowerShell):** `venv\Scripts\Activate.ps1`
   - **Windows (CMD):** `venv\Scripts\activate.bat`
   - **macOS/Linux:** `source venv/bin/activate`
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Running the App

Run the Flask server:
```bash
python app.py
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your web browser.

## Tech Stack

- **Backend**: Python, Flask, Feedparser, Requests
- **Frontend**: HTML5, Vanilla CSS (Glassmorphism, custom micro-animations), Vanilla JavaScript
- **Icons**: FontAwesome 6
- **Fonts**: Google Fonts (Inter, Outfit)
