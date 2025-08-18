# Flask Backend - Driver Monitoring System (Enhanced Version with Universal Frontend Support)
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import cv2
import numpy as np
import base64
import json
import os
import pygame
import threading
import time
from datetime import datetime
import random
from collections import deque, Counter
import logging

# Try to import tensorflow, but make it optional
try:
    from tensorflow.keras.models import load_model # type: ignore
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    print("[WARNING] TensorFlow not available. Using simplified detection only.")

# Try to import winsound for Windows, use fallback for other systems
try:
    import winsound
    WINSOUND_AVAILABLE = True
except ImportError:
    WINSOUND_AVAILABLE = False
    print("[INFO] winsound not available. Using pygame for alerts.")

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', '18d0db328a4b62c8387a8f3dfec6c9cb')

# Enhanced CORS configuration for universal frontend support
CORS(app, 
     origins="*",  # Allow all origins - can be restricted in production
     allow_headers=["Content-Type", "Authorization", "Access-Control-Allow-Credentials"],
     supports_credentials=True)

# Enhanced SocketIO configuration for universal frontend support
socketio = SocketIO(app, 
                   cors_allowed_origins="*",  # Allow all origins
                   async_mode='threading',
                   logger=True,
                   engineio_logger=True)

# Initialize pygame mixer for music
pygame.mixer.init()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class EnhancedMusicManager:
    def __init__(self, parent_system):
        """Initialize enhanced music manager with event deduplication"""
        self.parent = parent_system
        self.current_song = None
        self.current_emotion_playlist = None
        self.is_playing = False
        self.music_thread = None
        self.should_monitor = False
        self.auto_emotion_switch = True
        self.song_end_check_interval = 1.0  # Check every 1 second
        self.emotion_check_delay = 2.0  # Wait 2 seconds after song ends before checking emotion
        
        # Event deduplication
        self.last_event_id = 0
        self.last_music_start_emit = 0
        self.last_music_stop_emit = 0
        self.last_emotion_switch_emit = 0
        self.MUSIC_EVENT_COOLDOWN = 1.0  # 1 second cooldown between similar events
        
    def get_unique_event_id(self):
        """Generate unique event ID"""
        self.last_event_id += 1
        return f"{int(time.time())}_{self.last_event_id}"
    
    def emit_with_cooldown(self, event_type, data, cooldown_attr):
        """Emit event with cooldown to prevent duplicates"""
        current_time = time.time()
        last_emit_time = getattr(self, cooldown_attr, 0)
        
        if current_time - last_emit_time > self.MUSIC_EVENT_COOLDOWN:
            setattr(self, cooldown_attr, current_time)
            data['event_id'] = self.get_unique_event_id()
            socketio.emit(event_type, data)
            return True
        return False
        
    def start_music_monitoring(self):
        """Start monitoring music playback and emotion changes"""
        if not self.should_monitor:
            self.should_monitor = True
            self.music_thread = threading.Thread(target=self._music_monitor_loop, daemon=True)
            self.music_thread.start()
            print("[INFO] Music monitoring started")
    
    def stop_music_monitoring(self):
        """Stop monitoring music playback"""
        self.should_monitor = False
        if self.music_thread:
            self.music_thread.join(timeout=2.0)
        print("[INFO] Music monitoring stopped")
    
    def _music_monitor_loop(self):
        """Main music monitoring loop"""
        while self.should_monitor:
            try:
                if self.is_playing and self.auto_emotion_switch:
                    # Check if music is still playing
                    if not pygame.mixer.music.get_busy():
                        print("[INFO] Song ended, analyzing current emotion...")
                        
                        # Wait a moment before checking emotion
                        time.sleep(self.emotion_check_delay)
                        
                        if self.should_monitor:  # Check if still monitoring
                            self._handle_song_end()
                
                time.sleep(self.song_end_check_interval)
                
            except Exception as e:
                print(f"[ERROR] Music monitor error: {e}")
                time.sleep(1.0)
    
    def _handle_song_end(self):
        """Handle when a song ends - analyze emotion and play appropriate music"""
        try:
            # Get current emotion from parent system
            current_emotion = self.parent.current_emotion.lower()
            current_confidence = self.parent.current_confidence
            
            print(f"[INFO] Current emotion after song end: {current_emotion} (confidence: {current_confidence:.2f})")
            
            # Only switch if we have good confidence in the emotion
            if current_confidence > 0.6:
                # Map emotions to music folders
                emotion_to_folder = {
                    'happy': 'happy',
                    'sad': 'sad', 
                    'calm': 'neutral',
                    'angry': 'angry',
                    'sleepy': 'sleepy'
                }
                
                music_emotion = emotion_to_folder.get(current_emotion, 'neutral')
                
                # Only change music if emotion is different from current playlist
                if music_emotion != self.current_emotion_playlist:
                    print(f"[INFO] Emotion changed from {self.current_emotion_playlist} to {music_emotion}, switching music...")
                    self.play_music_for_emotion(music_emotion)
                    
                    # Emit emotion-based music change to frontend with cooldown
                    self.emit_with_cooldown('music_emotion_switch', {
                        'previous_emotion': self.current_emotion_playlist,
                        'new_emotion': music_emotion,
                        'confidence': current_confidence,
                        'timestamp': datetime.now().isoformat()
                    }, 'last_emotion_switch_emit')
                else:
                    # Same emotion, play another song from the same playlist
                    print(f"[INFO] Same emotion ({music_emotion}), playing next song...")
                    self.play_next_song_same_emotion()
            else:
                print(f"[INFO] Low confidence ({current_confidence:.2f}), keeping current playlist")
                self.play_next_song_same_emotion()
                
        except Exception as e:
            print(f"[ERROR] Error handling song end: {e}")
    
    def play_music_for_emotion(self, emotion):
        """Play music for specific emotion with enhanced tracking and deduplication"""
        try:
            music_files = self.parent.get_music_files(emotion)
            
            if not music_files:
                print(f"[WARNING] No music files found for emotion: {emotion}")
                return False
            
            # Select random song
            selected_file = random.choice(music_files)
            
            # Load and play
            pygame.mixer.music.load(selected_file)
            pygame.mixer.music.play(0)  # Play once (not looping)
            
            # Update state
            self.current_song = selected_file
            self.current_emotion_playlist = emotion
            self.is_playing = True
            self.parent.music_playing = True
            self.parent.current_playlist = emotion
            
            # Start monitoring if not already started
            if not self.should_monitor:
                self.start_music_monitoring()
            
            print(f"[INFO] Playing {emotion} music: {os.path.basename(selected_file)}")
            
            # Emit to frontend with cooldown
            self.emit_with_cooldown('music_started', {
                'emotion': emotion,
                'file': os.path.basename(selected_file),
                'timestamp': datetime.now().isoformat(),
                'auto_switch': self.auto_emotion_switch
            }, 'last_music_start_emit')
            
            return True
            
        except Exception as e:
            print(f"[ERROR] Error playing music for emotion {emotion}: {e}")
            return False
    
    def play_next_song_same_emotion(self):
        """Play next song from the same emotion playlist"""
        if self.current_emotion_playlist:
            self.play_music_for_emotion(self.current_emotion_playlist)
        else:
            print("[WARNING] No current playlist to continue")
    
    def stop_music(self):
        """Stop music playback with deduplication"""
        try:
            pygame.mixer.music.stop()
            self.is_playing = False
            self.parent.music_playing = False
            self.current_song = None
            self.current_emotion_playlist = None
            self.parent.current_playlist = None
            
            print("[INFO] Music stopped")
            
            # Emit to frontend with cooldown
            self.emit_with_cooldown('music_stopped', {
                'timestamp': datetime.now().isoformat()
            }, 'last_music_stop_emit')
            
        except Exception as e:
            print(f"[ERROR] Error stopping music: {e}")
    
    def pause_music(self):
        """Pause music playback"""
        try:
            pygame.mixer.music.pause()
            print("[INFO] Music paused")
        except Exception as e:
            print(f"[ERROR] Error pausing music: {e}")
    
    def resume_music(self):
        """Resume music playback"""
        try:
            pygame.mixer.music.unpause()
            print("[INFO] Music resumed")
        except Exception as e:
            print(f"[ERROR] Error resuming music: {e}")
    
    def set_auto_emotion_switch(self, enabled):
        """Enable or disable automatic emotion switching"""
        self.auto_emotion_switch = enabled
        print(f"[INFO] Auto emotion switch: {'enabled' if enabled else 'disabled'}")
        
        # Emit to frontend with cooldown
        self.emit_with_cooldown('auto_switch_changed', {
            'enabled': enabled,
            'timestamp': datetime.now().isoformat()
        }, 'last_emotion_switch_emit')
    
    def get_status(self):
        """Get current music status"""
        return {
            'is_playing': self.is_playing,
            'current_song': os.path.basename(self.current_song) if self.current_song else None,
            'current_emotion_playlist': self.current_emotion_playlist,
            'auto_emotion_switch': self.auto_emotion_switch,
            'is_busy': pygame.mixer.music.get_busy() if self.is_playing else False
        }

class SimplifiedDetectionSystem:
    def __init__(self):
        """Initialize combined drowsiness and simplified emotion detection system with event deduplication"""
        
        # Drowsiness Detection Setup
        self.drowsiness_model = None
        if TENSORFLOW_AVAILABLE:
            self.load_drowsiness_model()
        
        # Simplified Emotion Detection Setup (ONLY 3 EMOTIONS)
        self.CLASS_LABELS = ['Happy', 'Sad', 'Calm']
        self.CLASS_EMOJIS = ["😊", "😔", "😌"]
        self.CLASS_COLORS = [
            (0, 255, 255),   # Happy - Yellow (BGR)
            (255, 0, 0),     # Sad - Blue (BGR)
            (128, 128, 128)  # Calm - Gray (BGR)
        ]
        
        # Load Haar cascades
        self.face_cascade = None
        self.eye_cascade = None
        self.smile_cascade = None
        self.load_cascades()
        
        # Drowsiness constants
        self.IMG_SIZE = 145
        self.FONT = cv2.FONT_HERSHEY_SIMPLEX
        self.COLOR_ALERT = (0, 0, 255)  # Red
        self.COLOR_WARNING = (0, 165, 255)  # Orange
        self.COLOR_OK = (0, 255, 0)  # Green
        
        # Flask backend integration
        self.is_monitoring = False
        self.camera = None
        self.current_mood = "calm"
        self.drowsiness_detected = False
        self.drowsiness_score = 0
        self.confidence_score = 0.8
        self.alert_active = False
        self.music_playing = False
        self.current_playlist = None
        
        # Music folders mapping
        self.music_folders = {
            'happy': 'music/happy',
            'sad': 'music/sad',
            'neutral': 'music/neutral',
            'angry': 'music/angry',
            'sleepy': 'music/sleepy'
        }
        
        # Create music folders if they don't exist
        for folder in self.music_folders.values():
            os.makedirs(folder, exist_ok=True)
        
        # Drowsiness tracking
        self.closed_eye_frames = 0
        self.DROWSY_THRESHOLD = 25  # About 1 second at 30fps
        self.last_alert_time = 0
        self.ALERT_COOLDOWN = 3  # 3 seconds between alerts (increased)
        
        # Simplified emotion detection constants
        self.MIN_EMOTION_DURATION = 1.0   # Shorter duration for 3 emotions
        self.CONFIDENCE_THRESHOLD = 0.6   # Lower threshold for simpler detection
        self.ANALYSIS_WINDOW = 1.0        # Shorter window
        self.MIN_DETECTIONS = 3           # Fewer detections needed
        
        # Emotion state tracking
        self.current_emotion = "Calm"
        self.current_confidence = 0.8
        self.emotion_start_time = time.time()
        self.last_change_time = time.time()
        
        # Simple data collection
        self.emotion_buffer = []
        self.detection_history = deque(maxlen=30)
        
        # Session data
        self.session_data = {
            'start_time': None,
            'total_detections': 0,
            'mood_changes': [],
            'drowsiness_alerts': 0,
            'playlists_generated': 0
        }
        
        # Event deduplication tracking
        self.last_mood_change_emit = 0
        self.last_status_emit = 0
        self.last_drowsiness_alert_emit = 0
        self.last_mood_change_time = 0
        self.MOOD_CHANGE_COOLDOWN = 2.0  # 2 seconds between mood change emissions
        self.STATUS_UPDATE_COOLDOWN = 0.2  # 200ms between status updates
        self.DROWSINESS_ALERT_COOLDOWN = 5.0  # 5 seconds between drowsiness alerts
        
        # Initialize enhanced music manager
        self.music_manager = EnhancedMusicManager(self)
        
    def emit_with_cooldown(self, event_type, data, cooldown_attr, cooldown_time):
        """Emit event with cooldown to prevent duplicates"""
        current_time = time.time()
        last_emit_time = getattr(self, cooldown_attr, 0)
        
        if current_time - last_emit_time > cooldown_time:
            setattr(self, cooldown_attr, current_time)
            socketio.emit(event_type, data)
            return True
        return False
        
    def load_drowsiness_model(self):
        """Load drowsiness detection model"""
        try:
            if TENSORFLOW_AVAILABLE:
                if os.path.exists("drowsiness_model.h5"):
                    self.drowsiness_model = load_model("drowsiness_model.h5")
                    print("[INFO] Drowsiness model loaded successfully")
                else:
                    print("[WARNING] drowsiness_model.h5 not found. Using simplified detection.")
            else:
                print("[INFO] TensorFlow not available, using simplified drowsiness detection")
        except Exception as e:
            print(f"[ERROR] Failed to load drowsiness model: {e}")
            
    def load_cascades(self):
        """Load OpenCV detection cascades"""
        try:
            self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
            self.eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")
            self.smile_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_smile.xml")
            print("[INFO] Haar cascades loaded successfully")
        except Exception as e:
            print(f"[ERROR] Failed to load cascades: {e}")
    
    def preprocess_eye_region(self, eye_img):
        """Preprocess eye image for the model"""
        if eye_img is None or eye_img.size == 0:
            return None
        
        # Resize to model input size
        eye_img = cv2.resize(eye_img, (self.IMG_SIZE, self.IMG_SIZE))
        
        # Convert to RGB if needed (OpenCV uses BGR)
        eye_img = cv2.cvtColor(eye_img, cv2.COLOR_BGR2RGB)
        
        # Normalize pixel values
        eye_img = eye_img.astype("float32") / 255.0
        
        # Add batch dimension
        return eye_img.reshape(1, self.IMG_SIZE, self.IMG_SIZE, 3)

    def detect_eye_state(self, eye_region):
        """Detect if eye is open or closed using the model"""
        if self.drowsiness_model is None:
            return "Unknown", 0.0
            
        try:
            processed_eye = self.preprocess_eye_region(eye_region)
            if processed_eye is None:
                return "Unknown", 0.0
            
            # Get model prediction
            prediction = self.drowsiness_model.predict(processed_eye, verbose=0)
            
            # Compare only the "Closed" vs "Open" probabilities (indices 2 and 3)
            closed_prob = prediction[0][2]  # Index 2 = "Closed"
            open_prob = prediction[0][3]    # Index 3 = "Open"
            
            # Simple decision: trust the higher probability with lower threshold
            if closed_prob > open_prob:
                if closed_prob > 0.4:  # Lower threshold for closed detection
                    return "Closed", closed_prob
                else:
                    return "Unknown", closed_prob
            else:
                if open_prob > 0.4:  # Lower threshold for open detection
                    return "Open", open_prob
                else:
                    return "Unknown", open_prob
                    
        except Exception as e:
            print(f"[ERROR] Eye state detection error: {e}")
            return "Unknown", 0.0

    def play_drowsiness_alert(self):
        """Play alert sound with cooldown"""
        current_time = time.time()
        
        if current_time - self.last_alert_time > self.ALERT_COOLDOWN:
            try:
                if WINSOUND_AVAILABLE:
                    winsound.Beep(1000, 800)  # Higher frequency, longer duration
                else:
                    # Fallback using pygame
                    self.play_alert_sound()
                self.last_alert_time = current_time
                print("[ALERT] DROWSINESS DETECTED!")
            except Exception as e:
                print(f"[ALERT] DROWSINESS DETECTED! (Sound error: {e})")
    
    def detect_face_features(self, frame):
        """Detect face and basic features"""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        gray = cv2.equalizeHist(gray)
        
        faces = self.face_cascade.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=5, 
            minSize=(120, 120), maxSize=(400, 400)
        )
        
        if len(faces) == 0:
            return None
            
        face = max(faces, key=lambda f: f[2] * f[3])
        x, y, w, h = face
        
        face_gray = gray[y:y+h, x:x+w]
        
        # Detect eyes and smiles
        eyes = self.eye_cascade.detectMultiScale(
            face_gray, scaleFactor=1.1, minNeighbors=4,
            minSize=(15, 15)
        )
        
        smiles = self.smile_cascade.detectMultiScale(
            face_gray, scaleFactor=1.7, minNeighbors=22,
            minSize=(25, 25)
        )
        
        return {
            'face': (x, y, w, h),
            'face_gray': face_gray,
            'eyes': eyes,
            'smiles': smiles
        }
        
    def simple_3_emotion_analysis(self, features):
        """Simplified emotion detection for ONLY Happy, Sad, and Calm"""
        if features is None:
            return "Calm", 0.8, "No face detected"
            
        x, y, w, h = features['face']
        eyes = features['eyes']
        smiles = features['smiles']
        face_gray = features['face_gray']
        
        num_eyes = len(eyes)
        num_smiles = len(smiles)
        face_area = w * h
        
        # Calculate basic face metrics
        avg_brightness = np.mean(face_gray)
        face_std = np.std(face_gray)
        
        # Calculate face regions for analysis
        upper_half = face_gray[:h//2, :]     # Upper face (eyes, forehead)
        lower_half = face_gray[h//2:, :]     # Lower face (mouth, chin)
        eye_region = face_gray[h//4:h//2, :] # Eye area specifically
        
        # Calculate region metrics
        upper_brightness = np.mean(upper_half)
        lower_brightness = np.mean(lower_half)
        eye_brightness = np.mean(eye_region)
        upper_std = np.std(upper_half)
        
        # Eye analysis
        total_eye_area = 0
        eye_ratio = 0
        if num_eyes >= 2:
            total_eye_area = sum([ew * eh for (ex, ey, ew, eh) in eyes])
            eye_ratio = total_eye_area / face_area
        elif num_eyes == 1:
            ew, eh = eyes[0][2], eyes[0][3]
            total_eye_area = ew * eh
            eye_ratio = (total_eye_area * 2) / face_area  # Estimate for both eyes
            
        # Debug info
        debug_info = f"Bright:{avg_brightness:.0f} Std:{face_std:.0f} Eyes:{num_eyes} EyeRatio:{eye_ratio:.3f} Smiles:{num_smiles}"
        
        # SIMPLIFIED 3-EMOTION DETECTION
        
        # 1. HAPPY - Clear smile detection (highest priority)
        if num_smiles > 0:
            # Additional happiness indicators
            happiness_score = 3  # Base score for smile
            reasons = [f"smile_detected({num_smiles})"]
            
            # Boost confidence with additional happy indicators
            if eye_ratio > 0.04:  # Normal/bright eyes
                happiness_score += 1
                reasons.append("bright_eyes")
            
            if lower_brightness > upper_brightness:  # Brighter lower face (smile area)
                happiness_score += 1
                reasons.append("bright_smile_area")
            
            if face_std > 12:  # Some facial activity
                happiness_score += 1
                reasons.append("facial_activity")
            
            confidence = min(0.95, 0.75 + happiness_score * 0.05)
            reason = f"Happy: {', '.join(reasons)} (score: {happiness_score})"
            return "Happy", confidence, reason
        
        # 2. SAD - Droopy/closed eyes and low facial activity
        sadness_score = 0
        sadness_reasons = []
        
        # Primary sadness indicators
        if num_eyes <= 1:  # Few or no eyes detected (droopy/closed)
            sadness_score += 3
            sadness_reasons.append("droopy_or_closed_eyes")
        
        if eye_ratio < 0.03 and num_eyes >= 1:  # Very small eye area
            sadness_score += 2
            sadness_reasons.append(f"very_small_eyes({eye_ratio:.3f})")
        
        if face_std < 20:  # Low facial activity
            sadness_score += 2
            sadness_reasons.append(f"low_activity({face_std:.0f})")
        
        # Secondary sadness indicators
        if avg_brightness < 110:  # Dimmer overall face
            sadness_score += 2
            sadness_reasons.append(f"dim_face({avg_brightness:.0f})")
        
        if upper_brightness < avg_brightness - 2:  # Droopy upper face
            sadness_score += 1
            sadness_reasons.append("droopy_upper_face")
        
        if eye_brightness < avg_brightness - 3:  # Dark eye area
            sadness_score += 1
            sadness_reasons.append("dark_eyes")
        
        # Sadness detection - need clear sad indicators
        if sadness_score >= 4:  # Higher threshold to avoid false positives
            confidence = min(0.9, 0.7 + sadness_score * 0.03)
            reason = f"Sad: {', '.join(sadness_reasons)} (score: {sadness_score})"
            return "Sad", confidence, reason
        
        # 3. CALM - Everything else (default neutral state)
        calm_score = 0
        calm_reasons = []
        
        # Calm indicators
        if 1 <= num_eyes <= 2:  # Normal eye detection
            calm_score += 2
            calm_reasons.append(f"normal_eyes({num_eyes})")
        
        if 0.03 <= eye_ratio <= 0.08:  # Normal eye size
            calm_score += 2
            calm_reasons.append(f"normal_eye_size({eye_ratio:.3f})")
        
        if 20 <= face_std <= 35:  # Moderate facial activity
            calm_score += 1
            calm_reasons.append(f"moderate_activity({face_std:.0f})")
        
        if 105 <= avg_brightness <= 125:  # Normal brightness
            calm_score += 1
            calm_reasons.append(f"normal_brightness({avg_brightness:.0f})")
        
        # Default to calm with moderate confidence
        confidence = min(0.85, 0.65 + calm_score * 0.03)
        
        if calm_reasons:
            reason = f"Calm: {', '.join(calm_reasons)} (score: {calm_score})"
        else:
            reason = f"Calm: default_state - {debug_info}"
            
        return "Calm", confidence, reason
        
    def update_emotion_buffer(self, emotion, confidence, reason):
        """Add detection to buffer"""
        current_time = time.time()
        self.emotion_buffer.append((current_time, emotion, confidence, reason))
        
        # Remove old entries
        cutoff_time = current_time - self.ANALYSIS_WINDOW
        self.emotion_buffer = [
            entry for entry in self.emotion_buffer 
            if entry[0] > cutoff_time
        ]
        
        self.detection_history.append((current_time, emotion, confidence))
        
    def should_change_emotion(self):
        """Conservative emotion change logic for 3 emotions"""
        current_time = time.time()
        
        # Must wait minimum duration
        time_since_change = current_time - self.last_change_time
        if time_since_change < self.MIN_EMOTION_DURATION:
            return False, self.current_emotion, self.current_confidence, f"Time lock: {self.MIN_EMOTION_DURATION - time_since_change:.1f}s remaining"
        
        # Need enough data
        if len(self.emotion_buffer) < self.MIN_DETECTIONS:
            return False, self.current_emotion, self.current_confidence, f"Need {self.MIN_DETECTIONS - len(self.emotion_buffer)} more detections"
        
        # Find most common emotion in buffer
        emotions_in_buffer = [entry[1] for entry in self.emotion_buffer]
        emotion_counts = Counter(emotions_in_buffer)
        most_common_emotion, count = emotion_counts.most_common(1)[0]
        
        # Must be consistent (relaxed for 3 emotions)
        consistency = count / len(emotions_in_buffer)
        if consistency < 0.5:  # 50% agreement needed (relaxed for 3 emotions)
            return False, self.current_emotion, self.current_confidence, f"Not consistent enough: {consistency:.1f}"
        
        # Calculate average confidence for this emotion
        confidences = [entry[2] for entry in self.emotion_buffer if entry[1] == most_common_emotion]
        avg_confidence = np.mean(confidences)
        
        # Must be high confidence
        if avg_confidence < self.CONFIDENCE_THRESHOLD:
            return False, self.current_emotion, self.current_confidence, f"Low confidence: {avg_confidence:.2f}"
        
        # Only change if it's actually different
        if most_common_emotion == self.current_emotion:
            return False, self.current_emotion, self.current_confidence, "Same emotion"
        
        return True, most_common_emotion, avg_confidence, f"Consistent change: {consistency:.1f} consistency, {avg_confidence:.2f} confidence"
        
    def update_emotion_state(self, raw_emotion, raw_confidence, reason):
        """Update emotion state conservatively"""
        current_time = time.time()
        
        self.update_emotion_buffer(raw_emotion, raw_confidence, reason)
        
        should_change, new_emotion, new_confidence, change_reason = self.should_change_emotion()
        
        if should_change:
            self.current_emotion = new_emotion
            self.current_confidence = new_confidence
            self.last_change_time = current_time
            self.emotion_start_time = current_time
            print(f"🔄 EMOTION CHANGE: {new_emotion} ({change_reason})")
        
        emotion_duration = current_time - self.emotion_start_time
        time_until_change = max(0, self.MIN_EMOTION_DURATION - (current_time - self.last_change_time))
        
        return {
            'emotion': self.current_emotion,
            'confidence': self.current_confidence,
            'duration': emotion_duration,
            'raw_emotion': raw_emotion,
            'raw_confidence': raw_confidence,
            'change_reason': change_reason,
            'buffer_size': len(self.emotion_buffer),
            'time_until_change': time_until_change
        }

    def detect_drowsiness(self, frame):
        """Detect drowsiness using eye state analysis with improved algorithm"""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = self.face_cascade.detectMultiScale(gray, 1.1, 5)
        
        drowsy_score = 0
        eyes_detected = 0
        
        for (x, y, w, h) in faces:
            # Extract face region
            face_gray = gray[y:y+h, x:x+w]
            
            # Detect eyes within the face
            eyes = self.eye_cascade.detectMultiScale(
                face_gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(30, 30)
            )
            
            eye_states = []
            eyes_detected = len(eyes)
            
            # Process each detected eye for drowsiness
            for i, (ex, ey, ew, eh) in enumerate(eyes):
                # Calculate eye position relative to original frame
                eye_x = x + ex
                eye_y = y + ey
                
                # Extract eye region with padding
                padding = 10
                eye_region = frame[
                    max(0, eye_y - padding):eye_y + eh + padding,
                    max(0, eye_x - padding):eye_x + ew + padding
                ]
                
                # Detect eye state using model if available, otherwise use simple heuristics
                if self.drowsiness_model is not None:
                    eye_state, confidence = self.detect_eye_state(eye_region)
                else:
                    # Simple heuristic: if eye region is very small, consider it closed
                    eye_area = ew * eh
                    face_area = w * h
                    eye_ratio = eye_area / face_area
                    
                    if eye_ratio < 0.02:  # Very small eye area
                        eye_state = "Closed"
                        confidence = 0.7
                    else:
                        eye_state = "Open"
                        confidence = 0.6
                
                eye_states.append(eye_state)
                
                # Draw eye rectangle
                if eye_state == "Closed":
                    eye_color = self.COLOR_ALERT
                else:
                    eye_color = self.COLOR_OK
                    
                cv2.rectangle(frame, (eye_x, eye_y), (eye_x + ew, eye_y + eh), eye_color, 2)
            
            # Analyze overall eye state for drowsiness
            if len(eye_states) >= 1:
                closed_eyes = eye_states.count("Closed")
                total_eyes = len(eye_states)
                
                if closed_eyes >= 1:
                    self.closed_eye_frames += 1
                    drowsy_score = min(100, (self.closed_eye_frames / self.DROWSY_THRESHOLD) * 100)
                else:
                    self.closed_eye_frames = max(0, self.closed_eye_frames - 2)
                    drowsy_score = max(0, (self.closed_eye_frames / self.DROWSY_THRESHOLD) * 100)
            else:
                # No eyes detected, might be looking away or eyes closed
                self.closed_eye_frames += 1
                drowsy_score = min(100, (self.closed_eye_frames / self.DROWSY_THRESHOLD) * 100)
            
            # Draw main face rectangle
            face_color = self.COLOR_ALERT if drowsy_score > 70 else (self.COLOR_WARNING if drowsy_score > 30 else self.COLOR_OK)
            cv2.rectangle(frame, (x, y), (x + w, y + h), face_color, 2)
            
            break  # Only process the first face for drowsiness
        
        # Check for drowsiness alert
        if self.closed_eye_frames >= self.DROWSY_THRESHOLD:
            self.drowsiness_detected = True
            self.trigger_drowsiness_alert()
        else:
            self.drowsiness_detected = False
        
        self.drowsiness_score = drowsy_score
        return drowsy_score, eyes_detected
    
    def trigger_drowsiness_alert(self):
        """Trigger drowsiness alert with enhanced cooldown - THIS creates alerts"""
        current_time = time.time()
        
        # Enhanced cooldown logic - only alert if not active and enough time has passed
        if not self.alert_active and (current_time - self.last_drowsiness_alert_emit > self.DROWSINESS_ALERT_COOLDOWN):
            self.alert_active = True
            self.last_drowsiness_alert_emit = current_time
            self.session_data['drowsiness_alerts'] += 1
            
            # Play alert sound in separate thread
            threading.Thread(target=self.play_drowsiness_alert, daemon=True).start()
            
            # Emit alert to frontend with unique ID and cooldown
            alert_data = {
                'message': 'DROWSINESS DETECTED!',
                'severity': 'high',  # Only high severity creates alerts
                'timestamp': datetime.now().isoformat(),
                'alert_id': f"drowsy_{int(current_time)}"  # Unique ID
            }
            
            # This goes to BOTH the toast system AND the AlertSystem
            socketio.emit('drowsiness_alert', alert_data)
            print(f"[ALERT] Drowsiness alert emitted with ID: {alert_data['alert_id']}")
            
            # Reset alert after 5 seconds (longer reset time)
            threading.Timer(5.0, self.reset_alert).start()
        
    def play_alert_sound(self):
        """Play alert sound using pygame"""
        try:
            # Create a simple beep sound
            duration = 1000  # milliseconds
            freq = 1000  # Hz
            
            # Generate beep sound array
            sample_rate = 22050
            frames = int(duration * sample_rate / 1000)
            arr = np.zeros(frames)
            
            for i in range(frames):
                arr[i] = 32767 * np.sin(2 * np.pi * freq * i / sample_rate)
            
            arr = arr.astype(np.int16)
            
            # Play using pygame
            sound = pygame.sndarray.make_sound(arr)
            sound.play()
            
        except Exception as e:
            logger.error(f"Error playing alert sound: {e}")
    
    def reset_alert(self):
        """Reset alert state"""
        self.alert_active = False
    
    def get_music_files(self, emotion):
        """Get music files for specific emotion"""
        folder_path = self.music_folders.get(emotion, self.music_folders['neutral'])
        if not os.path.exists(folder_path):
            return []
        
        music_files = []
        for file in os.listdir(folder_path):
            if file.lower().endswith(('.mp3', '.wav', '.ogg')):
                music_files.append(os.path.join(folder_path, file))
        
        return music_files
    
    def play_music_for_emotion(self, emotion):
        """Enhanced music playing with automatic emotion switching"""
        return self.music_manager.play_music_for_emotion(emotion)
    
    def stop_music(self):
        """Enhanced music stopping"""
        self.music_manager.stop_music()
        self.music_manager.stop_music_monitoring()
    
    def emit_mood_change(self, previous_mood, new_mood, confidence):
        """Emit mood change with enhanced logging - NO ALERTS"""
        current_time = time.time()
        
        if current_time - self.last_mood_change_emit > self.MOOD_CHANGE_COOLDOWN:
            self.last_mood_change_emit = current_time
            mood_change_data = {
                'previous_mood': previous_mood,
                'new_mood': new_mood,
                'confidence': confidence,
                'timestamp': datetime.now().isoformat(),
                'music_will_auto_switch': self.music_manager.auto_emotion_switch
            }
            
            # ONLY emit mood_changed event - DO NOT add to alerts
            socketio.emit('mood_changed', mood_change_data)
            print(f"[BACKEND] Mood change emitted: {previous_mood} → {new_mood}")
        else:
            print(f"[BACKEND] Mood change blocked: {previous_mood} → {new_mood} (cooldown active)")

    def process_frame(self, frame):
        """Enhanced frame processing with music management and event deduplication"""
        # Detect drowsiness
        drowsy_score, eyes_detected = self.detect_drowsiness(frame)
        
        # Get emotion features
        emotion_features = self.detect_face_features(frame)
        
        # Process simplified emotion detection
        if emotion_features is not None:
            raw_emotion, raw_confidence, analysis_reason = self.simple_3_emotion_analysis(emotion_features)
            emotion_state = self.update_emotion_state(raw_emotion, raw_confidence, analysis_reason)
            
            emotion = emotion_state['emotion']
            confidence = emotion_state['confidence']
            
            # Update mood if changed significantly - WITH ENHANCED COOLDOWN
            if emotion != self.current_mood and confidence > 0.7:
                current_time = time.time()
                
                # Only change mood if enough time has passed since last change
                if current_time - self.last_mood_change_time > self.MOOD_CHANGE_COOLDOWN:
                    previous_mood = self.current_mood
                    self.current_mood = emotion.lower()
                    self.confidence_score = confidence
                    self.last_mood_change_time = current_time
                    
                    # Log mood change
                    self.session_data['mood_changes'].append({
                        'from': previous_mood,
                        'to': self.current_mood,
                        'confidence': confidence,
                        'timestamp': datetime.now().isoformat()
                    })
                    
                    # Only start music if no music is currently playing
                    # Let the music manager handle automatic switching
                    if not self.music_playing and self.current_mood != "calm":
                        music_emotion = "neutral" if self.current_mood == "calm" else self.current_mood
                        if self.music_manager.play_music_for_emotion(music_emotion):
                            self.session_data['playlists_generated'] += 1
                    
                    # Emit mood change with cooldown
                    self.emit_mood_change(previous_mood, self.current_mood, confidence)
        
        # Update session data
        self.session_data['total_detections'] += 1
        
        # Add status overlay to frame
        status_text = f"Mood: {self.current_mood.upper()} ({self.confidence_score:.2f})"
        cv2.putText(frame, status_text, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        
        drowsy_text = f"Drowsiness: {drowsy_score:.1f}%"
        color = (0, 0, 255) if drowsy_score > 50 else (0, 255, 0)
        cv2.putText(frame, drowsy_text, (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
        
        # Add music status to frame
        music_status = self.music_manager.get_status()
        if music_status['is_playing']:
            music_text = f"♪ {music_status['current_emotion_playlist']} | Auto: {'ON' if music_status['auto_emotion_switch'] else 'OFF'}"
            cv2.putText(frame, music_text, (10, 120), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1)
            
            if music_status['current_song']:
                song_text = f"Now: {music_status['current_song'][:30]}..."
                cv2.putText(frame, song_text, (10, 140), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (200, 200, 200), 1)
        
        if self.drowsiness_detected:
            cv2.putText(frame, "DROWSINESS ALERT!", (10, 90), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 3)
        
        return frame

# Initialize monitoring system
monitor = SimplifiedDetectionSystem()

# Enhanced CORS handling for API routes
@app.after_request
def after_request(response):
    """Add CORS headers to all responses"""
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    response.headers.add('Access-Control-Allow-Credentials', 'true')
    return response

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint for frontend verification"""
    return jsonify({
        'status': 'healthy',
        'service': 'Driver Monitoring System',
        'version': '2.0.0',
        'timestamp': datetime.now().isoformat(),
        'features': {
            'drowsiness_detection': True,
            'emotion_recognition': True,
            'music_management': True,
            'real_time_monitoring': True
        }
    })

# API Routes
@app.route('/api/start_monitoring', methods=['POST'])
def start_monitoring():
    """Start driver monitoring with enhanced music manager"""
    try:
        if not monitor.is_monitoring:
            # Try different camera indices if camera 0 fails
            camera_indices = [0, 1, 2]
            camera_opened = False
            
            for idx in camera_indices:
                try:
                    test_camera = cv2.VideoCapture(idx)
                    if test_camera.isOpened():
                        ret, frame = test_camera.read()
                        if ret:
                            monitor.camera = test_camera
                            camera_opened = True
                            print(f"[INFO] Camera opened successfully on index {idx}")
                            break
                        else:
                            test_camera.release()
                    else:
                        test_camera.release()
                except Exception as e:
                    print(f"[ERROR] Failed to open camera {idx}: {e}")
                    continue
            
            if not camera_opened:
                return jsonify({
                    'status': 'error',
                    'message': 'Failed to open camera. Please check camera connection and permissions.'
                })
            
            # Set camera properties
            monitor.camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            monitor.camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            monitor.camera.set(cv2.CAP_PROP_FPS, 30)
            
            monitor.is_monitoring = True
            monitor.session_data['start_time'] = datetime.now().isoformat()
            
            # Start monitoring thread
            threading.Thread(target=monitoring_loop, daemon=True).start()
            
            return jsonify({
                'status': 'success',
                'message': 'Monitoring started successfully with enhanced music system',
                'session_id': monitor.session_data['start_time'],
                'music_features': {
                    'auto_emotion_switch': True,
                    'continuous_playback': True,
                    'emotion_based_switching': True
                }
            })
        else:
            return jsonify({
                'status': 'error',
                'message': 'Monitoring already active'
            })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to start monitoring: {str(e)}'
        })

@app.route('/api/stop_monitoring', methods=['POST'])
def stop_monitoring():
    """Stop driver monitoring with enhanced music cleanup"""
    try:
        if monitor.is_monitoring:
            monitor.is_monitoring = False
            if monitor.camera:
                monitor.camera.release()
            
            # Enhanced music cleanup
            monitor.music_manager.stop_music()
            monitor.music_manager.stop_music_monitoring()
            
            return jsonify({
                'status': 'success',
                'message': 'Monitoring stopped successfully',
                'session_data': monitor.session_data
            })
        else:
            return jsonify({
                'status': 'error',
                'message': 'Monitoring not active'
            })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to stop monitoring: {str(e)}'
        })

@app.route('/api/status', methods=['GET'])
def get_status():
    """Get current monitoring status"""
    return jsonify({
        'is_monitoring': monitor.is_monitoring,
        'current_mood': monitor.current_mood,
        'confidence_score': monitor.confidence_score,
        'drowsiness_detected': monitor.drowsiness_detected,
        'drowsiness_score': monitor.drowsiness_score,
        'music_playing': monitor.music_playing,
        'current_playlist': monitor.current_playlist,
        'session_data': monitor.session_data,
        'music_status': monitor.music_manager.get_status()
    })

@app.route('/api/set_mood', methods=['POST'])
def set_mood():
    """Manually set mood"""
    try:
        data = request.json
        mood = data.get('mood', 'neutral')
        
        if mood in monitor.music_folders or mood == 'calm':
            previous_mood = monitor.current_mood
            monitor.current_mood = mood
            monitor.confidence_score = 0.9  # High confidence for manual setting
            
            # Play music for new mood
            if mood != "neutral" and mood != "calm":
                if monitor.play_music_for_emotion(mood):
                    monitor.session_data['playlists_generated'] += 1
            else:
                monitor.stop_music()
            
            return jsonify({
                'status': 'success',
                'message': f'Mood set to {mood}',
                'previous_mood': previous_mood,
                'new_mood': mood
            })
        else:
            return jsonify({
                'status': 'error',
                'message': 'Invalid mood'
            })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to set mood: {str(e)}'
        })

@app.route('/api/music/control', methods=['POST'])
def control_music():
    """Control music playback"""
    try:
        data = request.json
        action = data.get('action')
        
        if action == 'play':
            emotion = data.get('emotion', monitor.current_mood)
            if monitor.play_music_for_emotion(emotion):
                return jsonify({'status': 'success', 'message': 'Music started'})
            else:
                return jsonify({'status': 'error', 'message': 'Failed to start music'})
        
        elif action == 'stop':
            monitor.stop_music()
            return jsonify({'status': 'success', 'message': 'Music stopped'})
        
        elif action == 'pause':
            monitor.music_manager.pause_music()
            return jsonify({'status': 'success', 'message': 'Music paused'})
        
        elif action == 'resume':
            monitor.music_manager.resume_music()
            return jsonify({'status': 'success', 'message': 'Music resumed'})
        
        else:
            return jsonify({'status': 'error', 'message': 'Invalid action'})
            
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Music control failed: {str(e)}'
        })

@app.route('/api/music/control_enhanced', methods=['POST'])
def control_music_enhanced():
    """Enhanced music control with auto emotion switching"""
    try:
        data = request.json
        action = data.get('action')
        emotion = data.get('emotion')
        auto_switch = data.get('auto_switch')
        
        if action == 'play':
            target_emotion = emotion or monitor.current_mood
            success = monitor.music_manager.play_music_for_emotion(target_emotion)
        elif action == 'stop':
            monitor.music_manager.stop_music()
            success = True
        elif action == 'pause':
            monitor.music_manager.pause_music()
            success = True
        elif action == 'resume':
            monitor.music_manager.resume_music()
            success = True
        elif action == 'next':
            monitor.music_manager.play_next_song_same_emotion()
            success = True
        elif action == 'set_auto_switch':
            if auto_switch is not None:
                monitor.music_manager.set_auto_emotion_switch(auto_switch)
                success = True
            else:
                success = False
        else:
            success = False
        
        if success:
            return jsonify({
                'status': 'success', 
                'message': f'Music {action} successful',
                'music_status': monitor.music_manager.get_status()
            })
        else:
            return jsonify({'status': 'error', 'message': f'Failed to {action} music'})
            
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Enhanced music control failed: {str(e)}'
        })

@app.route('/api/music/status', methods=['GET'])
def get_music_status():
    """Get detailed music status"""
    try:
        return jsonify({
            'status': 'success',
            'music_status': monitor.music_manager.get_status()
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to get music status: {str(e)}'
        })

@app.route('/api/music/auto_switch', methods=['POST'])
def set_auto_emotion_switch():
    """Enable/disable automatic emotion switching"""
    try:
        data = request.json
        enabled = data.get('enabled', True)
        
        monitor.music_manager.set_auto_emotion_switch(enabled)
        
        return jsonify({
            'status': 'success',
            'message': f'Auto emotion switch {"enabled" if enabled else "disabled"}',
            'auto_switch_enabled': enabled
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to set auto switch: {str(e)}'
        })

@app.route('/api/music/folders', methods=['GET'])
def get_music_folders():
    """Get available music folders and files"""
    folders_info = {}
    
    for emotion, folder_path in monitor.music_folders.items():
        if os.path.exists(folder_path):
            files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.mp3', '.wav', '.ogg'))]
            folders_info[emotion] = {
                'folder_path': folder_path,
                'files': files,
                'count': len(files)
            }
        else:
            folders_info[emotion] = {
                'folder_path': folder_path,
                'files': [],
                'count': 0
            }
    
    return jsonify(folders_info)

def monitoring_loop():
    """Enhanced monitoring loop with music management and reduced duplicate events"""
    frame_count = 0
    last_status_emit = 0
    STATUS_EMIT_INTERVAL = monitor.STATUS_UPDATE_COOLDOWN  # Use cooldown from monitor
    
    print("[INFO] Enhanced monitoring loop started with automatic music switching and event deduplication")
    
    while monitor.is_monitoring:
        try:
            if monitor.camera and monitor.camera.isOpened():
                ret, frame = monitor.camera.read()
                if ret:
                    frame_count += 1
                    current_time = time.time()
                    
                    # Flip frame horizontally for mirror effect
                    frame = cv2.flip(frame, 1)
                    
                    # Process frame with enhanced music management
                    processed_frame = monitor.process_frame(frame)
                    
                    # Add enhanced frame info
                    cv2.putText(processed_frame, f"Frame: {frame_count}", 
                               (10, processed_frame.shape[0] - 60), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
                    
                    # Add music system info
                    cv2.putText(processed_frame, "Enhanced Music System: ON", 
                               (10, processed_frame.shape[0] - 40), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
                    
                    cv2.putText(processed_frame, "Auto-Switch: Emotion → Music", 
                               (10, processed_frame.shape[0] - 20), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
                    
                    # Encode frame for streaming (every frame)
                    _, buffer = cv2.imencode('.jpg', processed_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                    frame_data = base64.b64encode(buffer).decode('utf-8')
                    
                    # Emit frame to frontend (every frame for smooth video)
                    socketio.emit('video_frame', {
                        'frame': frame_data,
                        'timestamp': datetime.now().isoformat()
                    })
                    
                    # Emit status update with cooldown (reduced frequency)
                    if current_time - last_status_emit > STATUS_EMIT_INTERVAL:
                        last_status_emit = current_time
                        
                        status_data = {
                            'current_mood': monitor.current_mood,
                            'confidence_score': monitor.confidence_score,
                            'drowsiness_score': monitor.drowsiness_score,
                            'drowsiness_detected': monitor.drowsiness_detected,
                            'music_playing': monitor.music_playing,
                            'is_monitoring': monitor.is_monitoring,
                            'music_status': monitor.music_manager.get_status(),
                            'timestamp': datetime.now().isoformat()
                        }
                        
                        socketio.emit('status_update', status_data)
                    
                    time.sleep(0.033)  # ~30 FPS for video
                else:
                    logger.error("Failed to read frame from camera")
                    break
            else:
                logger.error("Camera not available")
                break
                
        except Exception as e:
            logger.error(f"Error in enhanced monitoring loop: {e}")
            break
    
    # Enhanced cleanup
    if monitor.camera:
        monitor.camera.release()
    
    if hasattr(monitor, 'music_manager'):
        monitor.music_manager.stop_music()
        monitor.music_manager.stop_music_monitoring()
    
    monitor.is_monitoring = False
    print("[INFO] Enhanced monitoring loop ended with cleanup")

# WebSocket Events with Event Deduplication
@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    print('Client connected')
    emit('connected', {'message': 'Connected to driver monitoring system'})

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    print('Client disconnected')

@socketio.on('request_status')
def handle_status_request():
    """Handle status request from client"""
    emit('status_update', {
        'current_mood': monitor.current_mood,
        'confidence_score': monitor.confidence_score,
        'drowsiness_score': monitor.drowsiness_score,
        'drowsiness_detected': monitor.drowsiness_detected,
        'music_playing': monitor.music_playing,
        'is_monitoring': monitor.is_monitoring,
        'music_status': monitor.music_manager.get_status(),
        'timestamp': datetime.now().isoformat()
    })

@socketio.on('music_control')
def handle_music_control(data):
    """Handle music control via WebSocket with deduplication"""
    try:
        action = data.get('action')
        emotion = data.get('emotion')
        auto_switch = data.get('auto_switch')
        
        success = False
        
        if action == 'play':
            target_emotion = emotion or monitor.current_mood
            success = monitor.music_manager.play_music_for_emotion(target_emotion)
        elif action == 'stop':
            monitor.music_manager.stop_music()
            success = True
        elif action == 'pause':
            monitor.music_manager.pause_music()
            success = True
        elif action == 'resume':
            monitor.music_manager.resume_music()
            success = True
        elif action == 'next':
            monitor.music_manager.play_next_song_same_emotion()
            success = True
        elif action == 'toggle_auto_switch':
            current_state = monitor.music_manager.auto_emotion_switch
            monitor.music_manager.set_auto_emotion_switch(not current_state)
            success = True
        
        emit('music_control_response', {
            'success': success,
            'action': action,
            'music_status': monitor.music_manager.get_status(),
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        emit('music_control_response', {
            'success': False,
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        })

@socketio.on('request_music_status')
def handle_music_status_request():
    """Handle music status request via WebSocket"""
    try:
        emit('music_status_update', {
            'music_status': monitor.music_manager.get_status(),
            'current_emotion': monitor.current_emotion,
            'confidence': monitor.current_confidence,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        emit('music_status_update', {
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        })

if __name__ == '__main__':
    # Create music folders with sample structure
    sample_music_structure = {
        'happy': ['happy_song1.mp3', 'happy_song2.mp3', 'happy_song3.mp3'],
        'sad': ['sad_song1.mp3', 'sad_song2.mp3', 'sad_song3.mp3'],
        'neutral': ['neutral_song1.mp3', 'neutral_song2.mp3', 'neutral_song3.mp3'],
        'angry': ['calm_song1.mp3', 'calm_song2.mp3', 'calm_song3.mp3'],
        'sleepy': ['energetic_song1.mp3', 'energetic_song2.mp3', 'energetic_song3.mp3']
    }
    
    # Create folder structure info file
    with open('music_folder_structure.json', 'w') as f:
        json.dump(sample_music_structure, f, indent=2)
    
    # Get configuration from environment variables or use defaults
    HOST = os.environ.get('HOST', '0.0.0.0')
    PORT = int(os.environ.get('PORT', 5000))
    DEBUG = os.environ.get('DEBUG', 'True').lower() == 'true'
    
    print("🚗 Driver Monitoring System Backend (Universal Frontend Support)")
    print("=" * 80)
    print("Backend features:")
    print("• Real-time drowsiness detection")
    print("• 3-emotion recognition (Happy, Sad, Calm)")
    print("• 🎵 ENHANCED: Automatic music switching after song ends")
    print("• 🎵 ENHANCED: Emotion-based playlist continuation")
    print("• 🌐 UNIVERSAL: Works with any frontend URL")
    print("• 🔒 CORS: Enabled for all origins (configure for production)")
    print()
    print("📁 Music Folder Structure:")
    for emotion, folder in monitor.music_folders.items():
        print(f"  {emotion}: {folder}")
    print()
    print("🌐 Network Configuration:")
    print(f"  Host: {HOST}")
    print(f"  Port: {PORT}")
    print(f"  Debug: {DEBUG}")
    print(f"  CORS: Enabled for all origins (*)")
    print()
    
    # Verify camera and music system
    print("🔍 System verification:")
    
    # Check camera
    camera_found = False
    for idx in [0, 1, 2]:
        test_cap = cv2.VideoCapture(idx)
        if test_cap.isOpened():
            ret, frame = test_cap.read()
            if ret:
                print(f"✅ Camera found at index {idx}")
                camera_found = True
                test_cap.release()
                break
            test_cap.release()
    
    if not camera_found:
        print("⚠️  No camera detected")
    
    # Check music folders
    total_songs = 0
    for emotion, folder in monitor.music_folders.items():
        if os.path.exists(folder):
            files = [f for f in os.listdir(folder) if f.lower().endswith(('.mp3', '.wav', '.ogg'))]
            total_songs += len(files)
            print(f"🎵 {emotion}: {len(files)} songs")
        else:
            print(f"📁 {emotion}: folder not found")
    
    print(f"🎵 Total songs available: {total_songs}")
    
    if total_songs == 0:
        print("⚠️  No music files found. Add music files to test the enhanced system!")
    
    print("\n🚀 Enhanced server starting with universal frontend support...")
    print(f"🔗 Backend URL: http://{HOST}:{PORT}")
    print("🔗 API Health Check: http://localhost:5000/api/health")
    print("🔗 Status Endpoint: http://localhost:5000/api/status")
    print("\n💡 Frontend developers can connect from any URL!")
    print("💡 Example frontend connection:")
    print("   - http://localhost:3000 (React)")
    print("   - http://localhost:5173 (Vite)")
    print("   - http://localhost:8080 (Vue)")
    print("   - Any custom domain or port")
    
    try:
        socketio.run(app, 
                    debug=DEBUG, 
                    host=HOST, 
                    port=PORT, 
                    allow_unsafe_werkzeug=True)
    except KeyboardInterrupt:
        print("\n⛔ Server stopped by user")
        if monitor.camera:
            monitor.camera.release()
        if hasattr(monitor, 'music_manager'):
            monitor.music_manager.stop_music()
            monitor.music_manager.stop_music_monitoring()
    except Exception as e:
        print(f"\n❌ Server error: {e}")
        if monitor.camera:
            monitor.camera.release()
        if hasattr(monitor, 'music_manager'):
            monitor.music_manager.stop_music()
            monitor.music_manager.stop_music_monitoring()