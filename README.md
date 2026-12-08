# 🌐 Vox Connect - Universal Speech Translation Platform

A production-level multilingual speech translation platform with real-time translation, video meetings, and two-person conversation mode. Built with HTML, CSS, vanilla JavaScript, and Python FastAPI with sq lite authentication

![Vox Connect Banner](https://img.shields.io/badge/Vox%20Connect-Universal%20Translation-667eea?style=for-the-badge)

## ✨ Features

### 🎙️ Microphone Translation
- Real-time speech-to-text using Web Speech API
- Instant translation to 60+ languages
- Auto-speak translated output
- Continuous recording mode

### 📝 Text Translation
- Type or paste text for instant translation
- Copy & speak functionality
- Language swap feature
- Character count

### 🎵 Audio File Translation
- Upload MP3, WAV, M4A, OGG, FLAC files
- Automatic transcription
- Full translation with voice output

### 🎬 Video Translation
- Upload MP4, WEBM, MOV, AVI files
- Generate translated subtitles
- Live subtitle overlay on video
- Download SRT subtitle files

### 📹 Meeting Room (Google Meet-style)
- Create/join meetings with unique codes
- WebRTC video calls
- Real-time chat with auto-translation
- Live captions (CC) with translation
- Screen sharing
- Mute/unmute controls
- 60+ languages supported

### 💬 Let's Talk Mode
- Two-person conversation on one device
- Press-to-speak interface
- Instant translation between any two languages
- Auto voice playback
- Chat bubble conversation display

### 🔐 Authentication System
- Secure login/signup with SQLite
- Password hashing with PBKDF2
- Session tokens with expiration
- Guest mode available
- Remember me functionality

### Dark and light mode
-user can switch they want 
-dark and bright interface 

## 🌍 Supported Languages (60+)

| Region | Languages |
|--------|-----------|
| **European** | English, Spanish, French, German, Italian, Portuguese, Dutch, Polish, Ukrainian, Russian, Greek, Swedish, Danish, Norwegian, Finnish, Czech, Hungarian, Romanian, Bulgarian, Croatian, Slovak, Slovenian, Lithuanian, Latvian, Estonian |
| **Asian** | Chinese, Japanese, Korean, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, Thai, Vietnamese, Indonesian, Malay, Filipino, Burmese, Khmer, Lao, Nepali, Sinhala |
| **Middle Eastern** | Arabic, Hebrew, Persian, Turkish |
| **African** | Swahili, Amharic, Zulu, Afrikaans |
| **Central Asian** | Georgian, Armenian, Azerbaijani, Kazakh, Uzbek, Mongolian |

## 🚀 Deployment

### Deploy to Hugging Face Spaces

1. **Create a new Space** on [Hugging Face](https://huggingface.co/spaces)
2. Select **Gradio** or **Docker** SDK
3. Upload these files:
   ```
   app.py
   requirements.txt
   static/
     ├── index.html
     ├── styles.css
     └── app.js
   ```
4. Your Space will automatically deploy!

### Local Development

```bash
# Clone the repository
git clone <your-repo>
cd vox-connect

# Install Python dependencies
pip install -r requirements.txt

# Run the FastAPI server
python app.py

# Open http://localhost:7860
```

### Docker Deployment

```dockerfile
FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 7860

CMD ["python", "app.py"]
```

## 📁 Project Structure

```
vox-connect/
├── app.py                 # FastAPI backend with SQLite auth
├── requirements.txt       # Python dependencies
├── static/
│   ├── index.html         # Main HTML with all pages
│   ├── styles.css         # Complete CSS styling
│   └── app.js             # Vanilla JavaScript application
├── vite.config.js         # Vite build configuration
└── README.md              # This file
```

## 🔧 Tech Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS variables, flexbox, grid
- **JavaScript (ES6+)** - Vanilla JS, no frameworks
- **Web Speech API** - Speech recognition & synthesis
- **MediaDevices API** - Camera & microphone access

### Backend
- **Python 3.10+**
- **FastAPI** - Web framework
- **FastAPI CORS** - Cross-origin support
- **SQLite (aiosqlite)** - Database for users & history
- **googletrans** - Google Translate API
- **gTTS** - Text-to-speech
- **SpeechRecognition** - Audio transcription

### Translation APIs (Multiple Fallbacks)
1. Backend API (googletrans)
2. MyMemory Translation API
3. LibreTranslate
4. Lingva Translate

## 🔐 Security Features

- Password hashing with PBKDF2 (260,000 iterations)
- Secure session tokens (64 bytes)
- HTTP-only cookies
- CSRF protection
- Input validation
- SQL injection prevention

## 📱 Responsive Design

- **Mobile-first** approach
- Hamburger menu on mobile
- Touch-friendly controls
- Optimized for all screen sizes

## ⚙️ API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/update-profile` - Update profile
- `POST /api/auth/change-password` - Change password

### Translation
- `POST /api/translate` - Translate text
- `GET /api/translate/history` - Get history
- `POST /api/tts` - Text-to-speech
- `POST /api/transcribe` - Audio transcription

### Meetings
- `POST /api/meetings/create` - Create meeting
- `POST /api/meetings/join/:code` - Join meeting
- `POST /api/meetings/:code/leave` - Leave meeting
- `POST /api/meetings/:code/chat` - Send message
- `GET /api/meetings/:code/messages` - Get messages

### Utility
- `GET /api/health` - Health check
- `GET /api/languages` - Get supported languages

## 🌟 Browser Support

| Browser | Speech Recognition | Full Support |
|---------|-------------------|--------------|
| Chrome | ✅ Full | ✅ |
| Edge | ✅ Full | ✅ |
| Firefox | ⚠️ Limited | ✅ |
| Safari | ⚠️ Limited | ✅ |

## 📄 License

MIT License - Feel free to use for personal or commercial projects.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**Built with ❤️ for breaking language barriers**
