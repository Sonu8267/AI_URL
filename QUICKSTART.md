# 🚀 Quick Start Guide

## Get Running in 5 Minutes

### Step 1: Open Terminal/Command Prompt
Navigate to the project directory:
```bash
cd "URL Shortner"
```

### Step 2: Create Virtual Environment (Optional but Recommended)

**Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Run the Application
```bash
python app.py
```

You should see:
```
 * Serving Flask app 'app'
 * Debug mode: on
 * Running on http://127.0.0.1:5000
```

### Step 5: Open in Browser
Click or copy-paste this URL in your browser:
```
http://localhost:5000
```

---

## 🎯 Features to Try

1. **Shorten a URL**
   - Paste a long URL in the input field
   - Click "Shorten URL"
   - See your short URL in the result card

2. **Copy Short URL**
   - Click the 📋 copy button next to the short URL
   - Paste it anywhere!

3. **View Your URLs**
   - Scroll to "Your Shortened URLs" section
   - See all your created URLs with click counts

4. **Search URLs**
   - Use the search box to find specific URLs
   - Works with original URL or short code

5. **Delete URL**
   - Click the 🗑️ delete button on any URL
   - Confirm the deletion

6. **Test Redirect**
   - Click the 🔗 open button
   - It should redirect to the original URL

---

## 📊 File Overview

| File | Purpose |
|------|---------|
| `app.py` | Flask backend with all routes |
| `database.py` | SQLite database operations |
| `index.html` | Main web page |
| `style.css` | All styling and animations |
| `script.js` | Frontend interactivity |
| `urls.db` | Auto-created database file |

---

## 🔧 Keyboard Shortcuts

- **Ctrl/Cmd + K** → Focus search
- **Ctrl/Cmd + Shift + N** → Focus URL input
- **Enter** → Shorten URL

---

## 💡 Tips

- Database is auto-created on first run
- Each short code is unique
- Click counts update when you visit a shortened URL
- Search is case-insensitive and searches both short codes and original URLs

---

## ❌ Troubleshooting

### "Port 5000 is already in use"
Edit `app.py` line 132:
```python
app.run(debug=True, host='0.0.0.0', port=5001)  # Change to 5001
```

### "Module not found" error
Make sure you activated the virtual environment:
```bash
# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

### Nothing showing after localhost:5000
Wait a few seconds and refresh the page. Check browser console (F12) for errors.

---

## 📚 Next Steps

- Read [README.md](README.md) for complete documentation
- Check [RESUME_BULLETS.md](RESUME_BULLETS.md) for resume talking points
- Modify colors in `style.css` to customize
- Add more features as needed!

---

**Happy shortening! 🎉**
