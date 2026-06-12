"""
URL Shortener Flask Application
A modern, full-featured URL shortening service with analytics
"""

from flask import Flask, render_template, request, jsonify, redirect
from database import (
    init_db, create_url, get_url, get_all_urls, 
    delete_url, search_urls, check_short_code_exists
)
import string
import random
from urllib.parse import urlparse
import re

app = Flask(__name__)
app.config['JSON_SORT_KEYS'] = False

# Initialize database
init_db()

# Configuration
SHORT_CODE_LENGTH = 6


def generate_short_code():
    """
    Generate a unique short code for URL shortening.
    
    Returns:
        str: A unique short code
    """
    characters = string.ascii_letters + string.digits
    
    while True:
        short_code = ''.join(random.choice(characters) for _ in range(SHORT_CODE_LENGTH))
        if not check_short_code_exists(short_code):
            return short_code


def is_valid_url(url):
    """
    Validate if the provided string is a valid URL.
    
    Args:
        url (str): URL string to validate
        
    Returns:
        bool: True if URL is valid, False otherwise
    """
    # Check if URL is empty
    if not url or not url.strip():
        return False
    
    url = url.strip()
    
    # Add protocol if missing
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url
    
    # Basic URL validation using regex
    url_pattern = re.compile(
        r'^https?://'  # http:// or https://
        r'(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|'  # domain
        r'localhost|'  # localhost
        r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})'  # IP
        r'(?::\d+)?'  # optional port
        r'(?:/?|[/?]\S+)$', re.IGNORECASE)
    
    return url_pattern.match(url) is not None


@app.route('/')
def index():
    """
    Render the main landing page.
    
    Returns:
        str: Rendered HTML template
    """
    return render_template('index.html')


@app.route('/api/shorten', methods=['POST'])
def shorten_url():
    """
    API endpoint to create a shortened URL.
    
    Expected JSON payload:
    {
        "original_url": "https://example.com/very/long/url"
    }
    
    Returns:
        JSON: Response with short_code, original_url, short_url, or error message
    """
    try:
        data = request.get_json()
        
        if not data or 'original_url' not in data:
            return jsonify({
                'success': False,
                'message': 'URL is required'
            }), 400
        
        original_url = data['original_url'].strip()
        
        # Validate URL
        if not is_valid_url(original_url):
            return jsonify({
                'success': False,
                'message': 'Please enter a valid URL'
            }), 400
        
        # Add protocol if missing
        if not original_url.startswith(('http://', 'https://')):
            original_url = 'https://' + original_url
        
        # Generate short code
        short_code = generate_short_code()
        
        # Store in database
        if create_url(short_code, original_url):
            short_url = f"{request.host_url.rstrip('/')}/s/{short_code}"
            return jsonify({
                'success': True,
                'message': 'URL shortened successfully',
                'short_code': short_code,
                'original_url': original_url,
                'short_url': short_url
            }), 201
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to create shortened URL'
            }), 500
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500


@app.route('/api/urls', methods=['GET'])
def get_urls():
    """
    API endpoint to retrieve all shortened URLs.
    
    Query Parameters:
        - search (optional): Search query for filtering URLs
    
    Returns:
        JSON: List of all shortened URLs with metadata
    """
    try:
        search_query = request.args.get('search', '').strip()
        
        if search_query:
            urls = search_urls(search_query)
        else:
            urls = get_all_urls()
        
        return jsonify({
            'success': True,
            'urls': urls,
            'total': len(urls)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500


@app.route('/api/delete/<short_code>', methods=['DELETE'])
def delete_short_url(short_code):
    """
    API endpoint to delete a shortened URL.
    
    URL Parameters:
        - short_code: The short code to delete
    
    Returns:
        JSON: Success or error message
    """
    try:
        if delete_url(short_code):
            return jsonify({
                'success': True,
                'message': 'URL deleted successfully'
            }), 200
        else:
            return jsonify({
                'success': False,
                'message': 'URL not found'
            }), 404
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500


@app.route('/s/<short_code>')
def redirect_to_url(short_code):
    """
    Redirect short URL to original URL and track the click.
    
    URL Parameters:
        - short_code: The short code to redirect
    
    Returns:
        Redirect response to original URL or 404 if not found
    """
    try:
        url_data = get_url(short_code)
        
        if url_data:
            return redirect(url_data['original_url'], code=301)
        else:
            return render_template('404.html'), 404
            
    except Exception as e:
        return render_template('404.html'), 404


@app.route('/api/stats/<short_code>', methods=['GET'])
def get_stats(short_code):
    """
    API endpoint to get statistics for a shortened URL.
    
    URL Parameters:
        - short_code: The short code to get stats for
    
    Returns:
        JSON: Statistics including click count and creation date
    """
    try:
        # Note: This doesn't increment the click count
        urls = get_all_urls()
        for url in urls:
            if url['short_code'] == short_code:
                return jsonify({
                    'success': True,
                    'data': url
                }), 200
        
        return jsonify({
            'success': False,
            'message': 'URL not found'
        }), 404
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500


@app.errorhandler(404)
def page_not_found(e):
    """Handle 404 errors."""
    return render_template('404.html'), 404


@app.errorhandler(500)
def internal_error(e):
    """Handle 500 errors."""
    return jsonify({
        'success': False,
        'message': 'Internal server error'
    }), 500


if __name__ == '__main__':
    # Run the Flask development server
    # For production, use a WSGI server like Gunicorn
    app.run(debug=True, host='0.0.0.0', port=5000)
