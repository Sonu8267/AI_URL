"""
Database module for URL Shortener application.
Handles SQLite database initialization and URL operations.
"""

import sqlite3
from datetime import datetime
from pathlib import Path

DATABASE_PATH = Path(__file__).parent / 'urls.db'


def get_connection():
    """
    Create and return a database connection.
    
    Returns:
        sqlite3.Connection: Database connection object
    """
    conn = sqlite3.connect(str(DATABASE_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """
    Initialize the database with required tables.
    Creates the 'urls' table if it doesn't exist.
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS urls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            short_code TEXT UNIQUE NOT NULL,
            original_url TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            click_count INTEGER DEFAULT 0,
            last_clicked TIMESTAMP
        )
    ''')
    
    conn.commit()
    conn.close()


def create_url(short_code, original_url):
    """
    Store a new shortened URL in the database.
    
    Args:
        short_code (str): The generated short code
        original_url (str): The original long URL
        
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO urls (short_code, original_url, created_at)
            VALUES (?, ?, ?)
        ''', (short_code, original_url, datetime.now()))
        
        conn.commit()
        conn.close()
        return True
    except sqlite3.IntegrityError:
        return False


def get_url(short_code):
    """
    Retrieve a URL by its short code and increment click count.
    
    Args:
        short_code (str): The short code to look up
        
    Returns:
        dict or None: URL data including original_url and click_count, or None if not found
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    # Get the URL
    cursor.execute('SELECT * FROM urls WHERE short_code = ?', (short_code,))
    result = cursor.fetchone()
    
    if result:
        # Update click count and last clicked timestamp
        cursor.execute('''
            UPDATE urls 
            SET click_count = click_count + 1, 
                last_clicked = ?
            WHERE short_code = ?
        ''', (datetime.now(), short_code))
        conn.commit()
    
    conn.close()
    return dict(result) if result else None


def get_all_urls():
    """
    Retrieve all shortened URLs from the database.
    
    Returns:
        list: List of dictionaries containing all URL records
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM urls ORDER BY created_at DESC')
    results = cursor.fetchall()
    
    conn.close()
    return [dict(row) for row in results]


def delete_url(short_code):
    """
    Delete a shortened URL from the database.
    
    Args:
        short_code (str): The short code to delete
        
    Returns:
        bool: True if deletion was successful, False otherwise
    """
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM urls WHERE short_code = ?', (short_code,))
        conn.commit()
        
        deleted = cursor.rowcount > 0
        conn.close()
        return deleted
    except Exception as e:
        return False


def search_urls(query):
    """
    Search for URLs by original URL or short code.
    
    Args:
        query (str): Search query string
        
    Returns:
        list: List of matching URL records
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    search_term = f"%{query}%"
    cursor.execute('''
        SELECT * FROM urls 
        WHERE original_url LIKE ? OR short_code LIKE ?
        ORDER BY created_at DESC
    ''', (search_term, search_term))
    
    results = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in results]


def check_short_code_exists(short_code):
    """
    Check if a short code already exists in the database.
    
    Args:
        short_code (str): The short code to check
        
    Returns:
        bool: True if short code exists, False otherwise
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT 1 FROM urls WHERE short_code = ?', (short_code,))
    exists = cursor.fetchone() is not None
    
    conn.close()
    return exists
