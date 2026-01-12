from garminconnect import Garmin
import json
import os
from http.server import BaseHTTPRequestHandler

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Get credentials from environment variables
        email = os.environ.get('GARMIN_EMAIL')
        password = os.environ.get('GARMIN_PASSWORD')
        
        if not email or not password:
            self.send_response(500)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({
                'success': False,
                'error': 'Garmin credentials not configured'
            }).encode())
            return
        
        try:
            # Login to Garmin Connect
            client = Garmin(email, password)
            client.login()
            
            # Fetch last 50 activities
            activities = client.get_activities(0, 50)
            
            # Filter and format running activities
            runs = []
            for activity in activities:
                if activity.get('activityType', {}).get('typeKey') == 'running':
                    runs.append({
                        'date': activity['startTimeLocal'].split(' ')[0],
                        'distance': round(activity['distance'] / 1000, 1),
                        'duration': round(activity['duration'] / 60),
                        'avgHR': activity.get('averageHR', 0),
                        'avgPace': round(activity['duration'] / 60 / (activity['distance'] / 1000), 2),
                        'calories': activity.get('calories', 0),
                        'elevationGain': activity.get('elevationGain', 0)
                    })
            
            # Return data
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({
                'success': True,
                'activities': runs
            }).encode())
            
        except Exception as e:
            self.send_response(500)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({
                'success': False,
                'error': str(e)
            }).encode())
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
