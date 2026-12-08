"""
Vox Connect — FastAPI + aiosqlite + Socket.IO
All DB bugs fixed:
  • Every cursor.fetchone() / fetchall() is awaited
  • Translation history saved on every /api/translate call
  • Audio / document processing saves history with user_id
  • Meetings + participants stored and updated in DB
  • Chat messages stored in DB
  • Theme column added safely (migration-safe)
  • History search / list endpoints fully work
"""

import os, re, json, secrets, uuid, base64, asyncio, shutil, traceback
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional, Dict
from contextlib import asynccontextmanager

import numpy as np
from scipy.io import wavfile
from pydub import AudioSegment
from pydub.effects import normalize
from werkzeug.security import generate_password_hash, check_password_hash
from langdetect import detect

from fastapi import (FastAPI, Request, Depends, HTTPException,
                     UploadFile, File, Form, BackgroundTasks)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse, HTMLResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

import socketio
import aiosqlite

# ── Optional deps ──────────────────────────────────────────────────────────────
try:
    import speech_recognition as sr
    SPEECH_RECOGNITION_AVAILABLE = True
    _rec = sr.Recognizer()
    _rec.energy_threshold = 200
    _rec.dynamic_energy_threshold = True
    _rec.pause_threshold = 1.2
except ImportError:
    SPEECH_RECOGNITION_AVAILABLE = False
    _rec = None

try:
    from googletrans import Translator
    GOOGLETRANS_AVAILABLE = True
    _translator = Translator()
except ImportError:
    GOOGLETRANS_AVAILABLE = False
    _translator = None

try:
    from gtts import gTTS
    GTTS_AVAILABLE = True
except ImportError:
    GTTS_AVAILABLE = False

try:
    import noisereduce as nr
    NOISEREDUCE_AVAILABLE = True
except ImportError:
    NOISEREDUCE_AVAILABLE = False

try:
    import requests as _req_lib
    REQUESTS_AVAILABLE = True
except ImportError:
    REQUESTS_AVAILABLE = False

try:
    from youtube_transcript_api import (YouTubeTranscriptApi,
                                         NoTranscriptFound, TranscriptsDisabled)
    YOUTUBE_TRANSCRIPT_AVAILABLE = True
except ImportError:
    YOUTUBE_TRANSCRIPT_AVAILABLE = False

try:
    import edge_tts
    EDGE_TTS_AVAILABLE = True
except ImportError:
    EDGE_TTS_AVAILABLE = False

# ── Config ─────────────────────────────────────────────────────────────────────
DATABASE_PATH    = os.environ.get('DATABASE_PATH', 'voxconnect.db')
UPLOAD_FOLDER    = "./temp_audio"
TEMP_DIR         = Path(UPLOAD_FOLDER)
TEMP_DIR.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD_BYTES = 25 * 1024 * 1024
SECRET_KEY       = os.environ.get('SECRET_KEY', secrets.token_hex(32))

# ── Auto-locate ffmpeg and add to PATH ─────────────────────────────────────────
_ffmpeg_paths = [
    r"C:\Users\subbu\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.1.2-full_build\bin",
    r"C:\ffmpeg\bin",
    r"C:\Program Files\ffmpeg\bin",
]
_ffmpeg_found = False
for _p in _ffmpeg_paths:
    if os.path.isdir(_p) and os.path.isfile(os.path.join(_p, "ffmpeg.exe")):
        os.environ["PATH"] = _p + os.pathsep + os.environ.get("PATH", "")
        _ffmpeg_found = True
        print(f"[FFmpeg] Found at: {_p}")
        break

if not _ffmpeg_found:
    # Try to find via where command
    try:
        import subprocess as _sp
        _r = _sp.run(["where", "ffmpeg"], capture_output=True, text=True, shell=True)
        if _r.returncode == 0 and _r.stdout.strip():
            _dir = os.path.dirname(_r.stdout.strip().split("\n")[0].strip())
            os.environ["PATH"] = _dir + os.pathsep + os.environ.get("PATH", "")
            print(f"[FFmpeg] Found at: {_dir}")
            _ffmpeg_found = True
    except Exception:
        pass


def _find_ffmpeg_executable() -> Optional[str]:
    """Return the resolved FFmpeg executable without relying on shell/PATH parsing."""
    if os.name == "nt":
        name = "ffmpeg.exe"
    else:
        name = "ffmpeg"
    for directory in os.environ.get("PATH", "").split(os.pathsep):
        candidate = Path(directory) / name
        if candidate.is_file():
            return str(candidate)
    return shutil.which(name)

LANG_TO_BCP47 = {
    "en":"en-US","fr":"fr-FR","es":"es-ES","de":"de-DE","it":"it-IT","pt":"pt-PT",
    "ru":"ru-RU","ja":"ja-JP","ko":"ko-KR","zh":"zh-CN","zh-tw":"zh-TW","ar":"ar-SA",
    "hi":"hi-IN","bn":"bn-BD","te":"te-IN","ta":"ta-IN","mr":"mr-IN","gu":"gu-IN",
    "kn":"kn-IN","ml":"ml-IN","pa":"pa-IN","ur":"ur-PK","th":"th-TH","vi":"vi-VN",
    "id":"id-ID","ms":"ms-MY","fil":"fil-PH","tr":"tr-TR","pl":"pl-PL","uk":"uk-UA",
    "nl":"nl-NL","el":"el-GR","he":"he-IL","sv":"sv-SE","da":"da-DK","no":"nb-NO",
    "fi":"fi-FI","cs":"cs-CZ","hu":"hu-HU","ro":"ro-RO","bg":"bg-BG","hr":"hr-HR",
    "sk":"sk-SK","sl":"sl-SI","lt":"lt-LT","lv":"lv-LV","et":"et-EE","fa":"fa-IR",
    "sw":"sw-KE","af":"af-ZA","ka":"ka-GE","hy":"hy-AM","az":"az-AZ","kk":"kk-KZ",
    "uz":"uz-UZ","mn":"mn-MN","ne":"ne-NP","si":"si-LK","km":"km-KH","lo":"lo-LA",
    "my":"my-MM","am":"am-ET","zu":"zu-ZA","sq":"sq-AL","mk":"mk-MK","bs":"bs-BA",
    "ca":"ca-ES","cy":"cy-GB","ga":"ga-IE","is":"is-IS","mt":"mt-MT",
    "ha":"ha-NG","yo":"yo-NG","ig":"ig-NG","so":"so-SO",
}
GTTS_LANG_MAP      = {"he":"iw","fil":"tl","zh":"zh-CN","zh-tw":"zh-TW","pt-br":"pt"}
TRANSLATE_LANG_MAP = {"zh":"zh-CN","zh-tw":"zh-TW","he":"iw","fil":"tl","nb":"no"}
SUPPORTED_LANGS    = set(LANG_TO_BCP47.keys())
MEETING_ROOMS: Dict = {}          # in-memory room state
_trans_cache: Dict  = {}
_CACHE_MAX          = 512


# =============================================================================
# DATABASE — schema + safe migration
# =============================================================================

async def _safe_add_column(db, table: str, col: str, definition: str):
    """Add a column only if it doesn't already exist."""
    try:
        cur = await db.execute(f"PRAGMA table_info({table})")
        cols = await cur.fetchall()
        names = [c[1] for c in cols]
        if col not in names:
            await db.execute(f"ALTER TABLE {table} ADD COLUMN {col} {definition}")
            print(f"[DB] Migration: added {table}.{col}")
    except Exception as e:
        print(f"[DB] Migration warning ({table}.{col}): {e}")


async def init_db():
    async with aiosqlite.connect(DATABASE_PATH) as db:
        # ── users ──────────────────────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id                INTEGER PRIMARY KEY AUTOINCREMENT,
                username          TEXT UNIQUE NOT NULL,
                email             TEXT UNIQUE NOT NULL,
                password_hash     TEXT NOT NULL,
                full_name         TEXT,
                preferred_language TEXT DEFAULT 'en',
                theme             TEXT DEFAULT 'dark',
                created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login        TIMESTAMP,
                is_active         BOOLEAN DEFAULT 1,
                settings          TEXT DEFAULT '{}'
            )''')

        # ── sessions ───────────────────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS sessions (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id    INTEGER NOT NULL,
                token      TEXT UNIQUE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expires_at TIMESTAMP NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )''')

        # ── translation_history ────────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS translation_history (
                id               INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id          INTEGER NOT NULL,
                source_lang      TEXT,
                target_lang      TEXT,
                source_text      TEXT,
                translated_text  TEXT,
                translation_type TEXT DEFAULT 'text',
                created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )''')

        # ── meetings ───────────────────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS meetings (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                code       TEXT UNIQUE NOT NULL,
                host_id    INTEGER,
                host_name  TEXT,
                status     TEXT DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                ended_at   TIMESTAMP,
                FOREIGN KEY(host_id) REFERENCES users(id) ON DELETE SET NULL
            )''')

        # ── meeting_participants ───────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS meeting_participants (
                id               INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id       INTEGER NOT NULL,
                user_id          INTEGER,
                socket_sid       TEXT,
                participant_name TEXT,
                participant_lang TEXT DEFAULT 'en',
                joined_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                left_at          TIMESTAMP,
                FOREIGN KEY(meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )''')

        # ── meeting_messages ───────────────────────────────────────────────
        await db.execute('''
            CREATE TABLE IF NOT EXISTS meeting_messages (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id  INTEGER NOT NULL,
                sender_name TEXT,
                sender_sid  TEXT,
                message     TEXT NOT NULL,
                source_lang TEXT DEFAULT 'en',
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )''')

        # ── indexes ────────────────────────────────────────────────────────
        await db.execute('CREATE INDEX IF NOT EXISTS idx_users_email              ON users(email)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_sessions_token           ON sessions(token)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_th_user                  ON translation_history(user_id)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_th_created               ON translation_history(created_at)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_meetings_code            ON meetings(code)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_mp_meeting               ON meeting_participants(meeting_id)')
        await db.execute('CREATE INDEX IF NOT EXISTS idx_mm_meeting               ON meeting_messages(meeting_id)')

        # ── safe migrations for existing databases ─────────────────────────
        await _safe_add_column(db, 'users', 'theme', "TEXT DEFAULT 'dark'")
        await _safe_add_column(db, 'meetings', 'host_name', "TEXT")
        await _safe_add_column(db, 'meeting_participants', 'participant_lang', "TEXT DEFAULT 'en'")

        await db.commit()
    print("[DB] Database ready")


# =============================================================================
# AUTH HELPERS
# =============================================================================

def generate_token():
    return secrets.token_urlsafe(64)

def hash_password(p):
    return generate_password_hash(p, method='pbkdf2:sha256:260000')

def verify_password(hashed, plain):
    return check_password_hash(hashed, plain)

security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> Optional[dict]:
    token = credentials.credentials if credentials else None
    if not token:
        return None
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            '''SELECT u.* FROM users u
               JOIN sessions s ON u.id = s.user_id
               WHERE s.token = ? AND s.expires_at > ? AND u.is_active = 1''',
            (token, datetime.now().isoformat()))
        row = await cur.fetchone()          # ← awaited
        return dict(row) if row else None


async def require_auth(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> dict:
    user = await get_current_user(credentials)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user


# =============================================================================
# TRANSLATION ENGINE
# =============================================================================

def _cache_get(k):  return _trans_cache.get(k)

def _cache_set(k, v):
    if len(_trans_cache) >= _CACHE_MAX:
        for old in list(_trans_cache)[:_CACHE_MAX // 4]:
            del _trans_cache[old]
    _trans_cache[k] = v


def _translate_single(text: str, src: str, tgt: str) -> Optional[str]:
    key = f"{src}|{tgt}|{text[:120]}"
    cached = _cache_get(key)
    if cached:
        return cached

    result = None

    # 1. googletrans
    if GOOGLETRANS_AVAILABLE and _translator:
        try:
            r = _translator.translate(text, src=src, dest=tgt)
            if r and r.text:
                result = r.text
        except Exception:
            pass

    # 2. MyMemory API (same source as reference app's translation.ts)
    if result is None and REQUESTS_AVAILABLE:
        try:
            r = _req_lib.get(
                "https://api.mymemory.translated.net/get",
                params={"q": text, "langpair": f"{src}|{tgt}", "mt": "1"},
                timeout=5)
            d = r.json()
            if d.get("responseStatus") == 200:
                t = d["responseData"]["translatedText"]
                if t and "MYMEMORY WARNING" not in t:
                    result = t
        except Exception:
            pass

    if result:
        _cache_set(key, result)
    return result


def translate_text_api(text: str, source_lang: str, target_lang: str) -> str:
    if not text:
        return ""
    text = text.strip()
    if not text:
        return ""
    if source_lang in ("auto", "") or not source_lang:
        try:
            source_lang = detect(text)
        except Exception:
            source_lang = "en"
    if source_lang == target_lang:
        return text
    src = TRANSLATE_LANG_MAP.get(source_lang, source_lang)
    tgt = TRANSLATE_LANG_MAP.get(target_lang, target_lang)
    if len(text) < 200:
        r = _translate_single(text, src, tgt)
        return r if r else text
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if s.strip()]
    return " ".join(_translate_single(s, src, tgt) or s for s in sentences) if sentences else text


# =============================================================================
# DB HELPER FUNCTIONS  (all async, all awaited, never raise)
# =============================================================================

async def db_save_translation(user_id: int, source_lang: str, target_lang: str,
                               source_text: str, translated_text: str,
                               translation_type: str = 'text'):
    if not user_id or user_id <= 0:
        return
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute('PRAGMA foreign_keys = ON')  # avoid FK issues on edge cases
            await db.execute(
                '''INSERT INTO translation_history
                   (user_id, source_lang, target_lang, source_text, translated_text, translation_type)
                   VALUES (?, ?, ?, ?, ?, ?)''',
                (user_id,
                 (source_lang or 'auto')[:20],
                 (target_lang or 'en')[:20],
                 (source_text or '')[:3000],
                 (translated_text or '')[:3000],
                 (translation_type or 'text')[:20]))
            await db.commit()
    except Exception as e:
        print(f"[DB] translation_history insert error (user={user_id}): {e}")


async def db_get_or_create_meeting(code: str, host_id: Optional[int],
                                    host_name: str) -> int:
    """Return meeting.id, creating row if not present."""
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            db.row_factory = aiosqlite.Row
            cur = await db.execute('SELECT id FROM meetings WHERE code = ?', (code,))
            row = await cur.fetchone()          # ← awaited
            if row:
                return int(row['id'])
            await db.execute(
                'INSERT INTO meetings (code, host_id, host_name, status) VALUES (?,?,?,?)',
                (code, host_id, host_name, 'active'))
            await db.commit()
            cur2 = await db.execute('SELECT id FROM meetings WHERE code = ?', (code,))
            row2 = await cur2.fetchone()        # ← awaited
            return int(row2['id']) if row2 else 0
    except Exception as e:
        print(f"[DB] db_get_or_create_meeting error: {e}")
        return 0


async def db_save_participant(meeting_id: int, user_id: Optional[int],
                               sid: str, name: str, lang: str):
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute(
                '''INSERT INTO meeting_participants
                   (meeting_id, user_id, socket_sid, participant_name, participant_lang)
                   VALUES (?,?,?,?,?)''',
                (meeting_id, user_id, sid, name, lang))
            await db.commit()
    except Exception as e:
        print(f"[DB] db_save_participant error: {e}")


async def db_participant_left(sid: str):
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute(
                'UPDATE meeting_participants SET left_at = ? WHERE socket_sid = ? AND left_at IS NULL',
                (datetime.now().isoformat(), sid))
            await db.commit()
    except Exception as e:
        print(f"[DB] db_participant_left error: {e}")


async def db_end_meeting(code: str):
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute(
                "UPDATE meetings SET status = 'ended', ended_at = ? WHERE code = ?",
                (datetime.now().isoformat(), code))
            await db.commit()
    except Exception as e:
        print(f"[DB] db_end_meeting error: {e}")


async def db_save_chat_message(meeting_id: int, sid: str,
                                sender_name: str, message: str, src_lang: str):
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute(
                '''INSERT INTO meeting_messages
                   (meeting_id, sender_sid, sender_name, message, source_lang)
                   VALUES (?,?,?,?,?)''',
                (meeting_id, sid, sender_name, message, src_lang))
            await db.commit()
    except Exception as e:
        print(f"[DB] db_save_chat_message error: {e}")


# =============================================================================
# SOCKET.IO + FASTAPI SETUP
# =============================================================================

sio = socketio.AsyncServer(
    async_mode='asgi', cors_allowed_origins='*',
    logger=False, engineio_logger=False,
    ping_timeout=60, ping_interval=25,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    shutil.rmtree(TEMP_DIR, ignore_errors=True)


fastapi_app = FastAPI(title="Vox Connect API", version="3.0.0", lifespan=lifespan)
fastapi_app.add_middleware(
    CORSMiddleware, allow_origins=["*"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

# Combined ASGI app
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)


# =============================================================================
# PYDANTIC MODELS
# =============================================================================

class SignupBody(BaseModel):
    username: str
    email: str
    password: str
    full_name: str = ""
    preferred_language: str = "en"

class LoginBody(BaseModel):
    login_id: str
    password: str
    remember_me: bool = False

class TranslateBody(BaseModel):
    text: str
    source_lang: str = "auto"
    target_lang: str = "en"

class TTSBody(BaseModel):
    text: str
    lang: str = "en"

class UpdateProfileBody(BaseModel):
    full_name: Optional[str] = None
    preferred_language: Optional[str] = None

class ChangePasswordBody(BaseModel):
    current_password: str
    new_password: str

class SetThemeBody(BaseModel):
    theme: str

class SearchHistoryBody(BaseModel):
    query: Optional[str] = None
    source_lang: Optional[str] = None
    target_lang: Optional[str] = None
    limit: int = 50
    offset: int = 0

class YTCaptionsBody(BaseModel):
    url: str
    source_lang: str = "auto"
    target_lang: str = "en"


# =============================================================================
# AUTH ROUTES
# =============================================================================

@fastapi_app.post("/api/auth/signup", status_code=201)
async def signup(body: SignupBody):
    username = body.username.strip().lower()
    email    = body.email.strip().lower()
    if len(username) < 3:
        raise HTTPException(400, "Username min 3 chars")
    if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        raise HTTPException(400, "Invalid email")
    if len(body.password) < 6:
        raise HTTPException(400, "Password min 6 chars")

    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            'SELECT id FROM users WHERE username = ? OR email = ?', (username, email))
        if await cur.fetchone():            # ← awaited
            raise HTTPException(409, "Username or email already exists")

        await db.execute(
            'INSERT INTO users (username, email, password_hash, full_name, preferred_language)'
            ' VALUES (?,?,?,?,?)',
            (username, email, hash_password(body.password),
             body.full_name, body.preferred_language))
        await db.commit()

        cur2 = await db.execute('SELECT id FROM users WHERE username = ?', (username,))
        row = await cur2.fetchone()         # ← awaited
        uid = row['id']

        token = generate_token()
        await db.execute(
            'INSERT INTO sessions (user_id, token, expires_at) VALUES (?,?,?)',
            (uid, token, (datetime.now() + timedelta(days=7)).isoformat()))
        await db.commit()

    return {
        "success": True, "token": token,
        "user": {"id": uid, "username": username, "email": email,
                 "full_name": body.full_name, "preferred_language": body.preferred_language}
    }


@fastapi_app.post("/api/auth/login")
async def login(body: LoginBody):
    lid = body.login_id.strip().lower()
    if not lid or not body.password:
        raise HTTPException(400, "Credentials required")

    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            'SELECT * FROM users WHERE (email = ? OR username = ?) AND is_active = 1',
            (lid, lid))
        u = await cur.fetchone()            # ← awaited
        if not u or not verify_password(u['password_hash'], body.password):
            raise HTTPException(401, "Invalid credentials")

        await db.execute(
            'UPDATE users SET last_login = ? WHERE id = ?',
            (datetime.now().isoformat(), u['id']))
        token = generate_token()
        days  = 30 if body.remember_me else 7
        await db.execute(
            'INSERT INTO sessions (user_id, token, expires_at) VALUES (?,?,?)',
            (u['id'], token, (datetime.now() + timedelta(days=days)).isoformat()))
        await db.commit()

    return {
        "success": True, "token": token,
        "user": {"id": u['id'], "username": u['username'], "email": u['email'],
                 "full_name": u['full_name'], "preferred_language": u['preferred_language']}
    }


@fastapi_app.post("/api/auth/logout")
async def logout(user: dict = Depends(require_auth),
                 credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    token = credentials.credentials if credentials else None
    if token:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute('DELETE FROM sessions WHERE token = ?', (token,))
            await db.commit()
    return {"success": True}


@fastapi_app.get("/api/auth/me")
async def get_me(user: dict = Depends(require_auth)):
    return {"user": {"id": user['id'], "username": user['username'],
                     "email": user['email'], "full_name": user['full_name'],
                     "preferred_language": user['preferred_language']}}


@fastapi_app.put("/api/auth/update-profile")
async def update_profile(body: UpdateProfileBody, user: dict = Depends(require_auth)):
    updates, params = [], []
    if body.full_name is not None:
        updates.append('full_name = ?'); params.append(body.full_name)
    if body.preferred_language is not None:
        updates.append('preferred_language = ?'); params.append(body.preferred_language)
    if updates:
        params.append(user['id'])
        async with aiosqlite.connect(DATABASE_PATH) as db:
            await db.execute(f'UPDATE users SET {", ".join(updates)} WHERE id = ?', params)
            await db.commit()
    return {"success": True}


@fastapi_app.post("/api/auth/change-password")
async def change_password(body: ChangePasswordBody, user: dict = Depends(require_auth)):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute('SELECT password_hash FROM users WHERE id = ?', (user['id'],))
        row = await cur.fetchone()          # ← awaited
        if not row or not verify_password(row['password_hash'], body.current_password):
            raise HTTPException(400, "Wrong current password")
        if len(body.new_password) < 6:
            raise HTTPException(400, "Password min 6 chars")
        await db.execute(
            'UPDATE users SET password_hash = ? WHERE id = ?',
            (hash_password(body.new_password), user['id']))
        await db.commit()
    return {"success": True}


# =============================================================================
# THEME
# =============================================================================

@fastapi_app.post("/api/settings/theme")
async def set_theme(body: SetThemeBody, user: dict = Depends(require_auth)):
    if body.theme not in ('dark', 'light', 'system'):
        raise HTTPException(400, "Theme must be dark / light / system")
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute('UPDATE users SET theme = ? WHERE id = ?', (body.theme, user['id']))
        await db.commit()
    return {"success": True, "theme": body.theme}


@fastapi_app.get("/api/settings/theme")
async def get_theme(user: dict = Depends(require_auth)):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute('SELECT theme FROM users WHERE id = ?', (user['id'],))
        row = await cur.fetchone()          # ← awaited
        theme = (row['theme'] if row and row['theme'] else 'dark')
    return {"theme": theme}


# =============================================================================
# TRANSLATION  — saves history for every authenticated call
# =============================================================================

@fastapi_app.post("/api/translate")
async def translate_route(body: TranslateBody,
                          user: Optional[dict] = Depends(get_current_user)):
    text = body.text.strip()
    if not text:
        raise HTTPException(400, "Text required")

    translated = translate_text_api(text, body.source_lang, body.target_lang)

    # ── save to DB for authenticated users ──────────────────────────────────
    if user and user.get('id') and int(user['id']) != 0:
        await db_save_translation(
            int(user['id']), body.source_lang, body.target_lang,
            text, translated, 'text')

    return {"success": True, "translated_text": translated}


# =============================================================================
# TRANSLATION HISTORY
# =============================================================================

@fastapi_app.get("/api/translation-history")
async def get_history(limit: int = 50, offset: int = 0,
                      user: dict = Depends(require_auth)):
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            db.row_factory = aiosqlite.Row
            # Enforce sane bounds
            limit  = max(1, min(limit, 200))
            offset = max(0, offset)

            cur_c = await db.execute(
                'SELECT COUNT(*) AS total FROM translation_history WHERE user_id = ?',
                (user['id'],))
            cnt   = await cur_c.fetchone()
            total = int(cnt['total']) if cnt else 0

            cur = await db.execute(
                '''SELECT id, source_lang, target_lang, source_text, translated_text,
                          translation_type, created_at
                   FROM translation_history
                   WHERE user_id = ?
                   ORDER BY created_at DESC
                   LIMIT ? OFFSET ?''',
                (user['id'], limit, offset))
            rows = await cur.fetchall()

        return {
            "success": True,
            "total":   total,
            "limit":   limit,
            "offset":  offset,
            "results": [dict(r) for r in rows]
        }
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(500, f"Failed to load history: {e}")


@fastapi_app.post("/api/translation-history/search")
async def search_history(body: SearchHistoryBody, user: dict = Depends(require_auth)):
    conds  = ['user_id = ?']
    params = [user['id']]

    if body.source_lang:
        conds.append('source_lang = ?'); params.append(body.source_lang)
    if body.target_lang:
        conds.append('target_lang = ?'); params.append(body.target_lang)
    if body.query and body.query.strip():
        conds.append('(source_text LIKE ? OR translated_text LIKE ?)')
        q = f"%{body.query.strip()}%"; params.extend([q, q])

    where = ' AND '.join(conds)

    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row

        cur_c = await db.execute(
            f'SELECT COUNT(*) AS total FROM translation_history WHERE {where}', params)
        cnt = await cur_c.fetchone()        # ← awaited
        total = int(cnt['total']) if cnt else 0

        cur = await db.execute(
            f'''SELECT id, source_lang, target_lang, source_text, translated_text,
                       translation_type, created_at
                FROM translation_history
                WHERE {where}
                ORDER BY created_at DESC
                LIMIT ? OFFSET ?''',
            params + [body.limit, body.offset])
        rows = await cur.fetchall()         # ← awaited

    return {
        "success": True,
        "total": total,
        "offset": body.offset,
        "limit": body.limit,
        "results": [dict(r) for r in rows]
    }


@fastapi_app.delete("/api/translation-history")
async def clear_history(user: dict = Depends(require_auth)):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute('DELETE FROM translation_history WHERE user_id = ?', (user['id'],))
        await db.commit()
    return {"success": True}


# =============================================================================
# AUDIO PROCESSING  — saves history with user_id
# =============================================================================

@fastapi_app.post("/process_audio")
async def process_audio(
    audio:       UploadFile = File(...),
    source_lang: str        = Form("auto"),
    target_lang: str        = Form("en"),
    user_id:     str        = Form(""),   # ← new: sent by frontend
):
    if not SPEECH_RECOGNITION_AVAILABLE:
        raise HTTPException(503, "SpeechRecognition not installed")
    content = await audio.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File too large (max 25 MB)")

    fid      = uuid.uuid4().hex
    raw_path = TEMP_DIR / f"{fid}_raw"
    wav_path = TEMP_DIR / f"{fid}.wav"
    mp3_path = TEMP_DIR / f"{fid}.mp3"

    try:
        raw_path.write_bytes(content)
        seg = AudioSegment.from_file(raw_path).set_channels(1).set_frame_rate(16000)
        seg = normalize(seg)
        seg.export(wav_path, format="wav")

        if NOISEREDUCE_AVAILABLE:
            try:
                sr_, data = wavfile.read(wav_path)
                if len(data.shape) > 1: data = data[:, 0]
                rd = nr.reduce_noise(y=data, sr=sr_, prop_decrease=0.85, stationary=True)
                rd = nr.reduce_noise(y=rd,   sr=sr_, prop_decrease=0.75, stationary=False)
                pk = np.max(np.abs(rd))
                if pk > 0: rd = (rd / pk * 32767 * 0.9).astype(np.int16)
                wavfile.write(wav_path, sr_, rd)
            except Exception:
                pass

        sr_lang = LANG_TO_BCP47.get(source_lang, "en-US") if source_lang not in ("auto", "") else "en-US"
        with sr.AudioFile(str(wav_path)) as src:
            _rec.adjust_for_ambient_noise(src, duration=0.5)
            audio_data = _rec.record(src)

        try:
            spoken = _rec.recognize_google(audio_data, language=sr_lang)
        except sr.UnknownValueError:
            raise HTTPException(400, "Could not detect speech.")
        except sr.RequestError as e:
            raise HTTPException(503, f"Speech service: {e}")

        spoken = spoken.strip()
        if len(spoken) < 2:
            raise HTTPException(400, "Could not detect speech clearly")

        if source_lang in ("auto", ""):
            try:   source_lang = detect(spoken)
            except: source_lang = "en"

        translated = translate_text_api(spoken, source_lang, target_lang)

        # ── save history ──────────────────────────────────────────────────
        if user_id and user_id.isdigit() and int(user_id) > 0:
            await db_save_translation(int(user_id), source_lang, target_lang,
                                       spoken, translated, 'audio')

        audio_b64 = None
        if translated:
            try:
                if EDGE_TTS_AVAILABLE:
                    bcp  = LANG_TO_BCP47.get(target_lang, target_lang)
                    comm = edge_tts.Communicate(translated, bcp)
                    await comm.save(str(mp3_path))
                elif GTTS_AVAILABLE:
                    gTTS(text=translated, lang=GTTS_LANG_MAP.get(target_lang, target_lang)).save(str(mp3_path))
                if mp3_path.exists():
                    audio_b64 = base64.b64encode(mp3_path.read_bytes()).decode()
            except Exception as e:
                print(f"TTS error: {e}")

        return {"success": True, "transcription": spoken, "translation": translated,
                "source_lang": source_lang, "target_lang": target_lang, "audio_b64": audio_b64}

    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(500, str(e))
    finally:
        for f in [raw_path, wav_path, mp3_path]:
            try:
                if f.exists(): f.unlink()
            except Exception:
                pass


# =============================================================================
# VIDEO PROCESSING
# =============================================================================

@fastapi_app.post("/process_video")
async def process_video(
    video:       UploadFile = File(...),
    source_lang: str        = Form("auto"),
    target_lang: str        = Form("en"),
):
    if not SPEECH_RECOGNITION_AVAILABLE:
        raise HTTPException(503, "SpeechRecognition not installed")
    content   = await video.read()
    if not content:
        raise HTTPException(400, "The uploaded video is empty")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"Video is too large. Maximum size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB")
    fid       = uuid.uuid4().hex
    ext       = Path(video.filename or 'v.mp4').suffix or '.mp4'
    if ext.lower() not in {'.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v'}:
        raise HTTPException(400, "Unsupported video format")
    raw_path  = TEMP_DIR / f"{fid}_video{ext}"
    audio_path= TEMP_DIR / f"{fid}_audio.wav"
    chunk_dir = TEMP_DIR / f"{fid}_chunks"
    chunk_dir.mkdir(exist_ok=True)

    try:
        raw_path.write_bytes(content)
        import subprocess
        ffmpeg = _find_ffmpeg_executable()
        if not ffmpeg:
            raise HTTPException(503, "FFmpeg is not installed or not found")
        cmd = [
            ffmpeg, "-hide_banner", "-y",
            "-i", str(raw_path),
            "-map", "0:a:0",
            "-vn", "-ac", "1", "-ar", "16000",
            "-sample_fmt", "s16", str(audio_path),
        ]
        r = subprocess.run(
            cmd, shell=False,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            timeout=300)
        if r.returncode != 0:
            stderr_text = r.stderr.decode('utf-8', errors='replace').strip()
            lower_stderr = stderr_text.lower()
            if "matches no streams" in lower_stderr or "does not contain any stream" in lower_stderr:
                detail_line = "The video does not contain an audio track"
            else:
                detail_line = next(
                (line.strip() for line in reversed(stderr_text.splitlines())
                 if line.strip().lower().startswith(("error", "[error]"))),
                stderr_text.splitlines()[-1].strip() if stderr_text.splitlines() else "Unknown FFmpeg error",
                )
            print(f"[FFmpeg] Error: {stderr_text[-2000:]}")
            raise HTTPException(500, f"Failed to extract audio: {detail_line}")

        seg = AudioSegment.from_wav(str(audio_path)).set_channels(1).set_frame_rate(16000)
        seg = normalize(seg)
        seg.export(str(audio_path), format='wav')
        duration_ms = len(seg)
        if duration_ms < 500:
            raise HTTPException(400, "No detectable audio track")

        sr_lang     = LANG_TO_BCP47.get(source_lang, "en-US") if source_lang not in ("auto", "") else "en-US"
        subtitles   = []; sub_index = 1; offset_ms = 0; last_spoken = ""
        chunk_ms = 8000; overlap_ms = 1000

        while offset_ms < duration_ms:
            end_ms = min(offset_ms + chunk_ms, duration_ms)
            chunk  = seg[offset_ms:end_ms]
            if len(chunk) < 500 or chunk.dBFS < -42:
                offset_ms = end_ms - overlap_ms if end_ms < duration_ms else end_ms
                continue
            cp = chunk_dir / f"c{sub_index}.wav"
            chunk.set_channels(1).set_frame_rate(16000).export(str(cp), format='wav')
            try:
                with sr.AudioFile(str(cp)) as src:
                    _rec.adjust_for_ambient_noise(src, duration=0.2)
                    ad = _rec.record(src)
                results = _rec.recognize_google(ad, language=sr_lang, show_all=True)
                if results and 'alternative' in results:
                    spoken = max(results['alternative'],
                                 key=lambda x: x.get('confidence', 0)).get('transcript', '').strip()
                    if spoken and spoken != last_spoken and len(spoken) >= 2:
                        if source_lang in ("auto", "") and sub_index == 1:
                            try:   source_lang = detect(spoken)
                            except: source_lang = "en"
                        translated = translate_text_api(spoken, source_lang, target_lang)
                        ms2srt = lambda ms: (
                            f"{ms//3600000:02d}:{(ms%3600000)//60000:02d}:"
                            f"{(ms%60000)//1000:02d},{ms%1000:03d}")
                        subtitles.append({'index': sub_index,
                            'start_time': ms2srt(offset_ms), 'end_time': ms2srt(end_ms),
                            'original': spoken, 'translated': translated})
                        last_spoken = spoken; sub_index += 1
            except sr.UnknownValueError:
                pass
            except sr.RequestError as e:
                raise HTTPException(503, f"Speech API: {e}")
            except Exception as e:
                print(f"Chunk {sub_index}: {e}")
            offset_ms = end_ms - overlap_ms if end_ms < duration_ms else end_ms

        if not subtitles:
            raise HTTPException(400, "No speech detected in video")

        srt = '\n'.join(
            f"{s['index']}\n{s['start_time']} --> {s['end_time']}\n{s['translated']}\n"
            for s in subtitles)
        return {"success": True, "subtitles": subtitles, "srt": srt,
                "source_lang": source_lang, "target_lang": target_lang}

    except HTTPException:
        raise
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Video audio extraction timed out")
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(500, str(e))
    finally:
        for f in [raw_path, audio_path]:
            try:
                if f.exists(): f.unlink()
            except Exception:
                pass
        shutil.rmtree(chunk_dir, ignore_errors=True)
        shutil.rmtree(chunk_dir, ignore_errors=True)


# =============================================================================
# DOCUMENT PROCESSING  — saves history with user_id
# =============================================================================

@fastapi_app.post("/process_document")
async def process_document(
    document:    UploadFile = File(...),
    source_lang: str        = Form("auto"),
    target_lang: str        = Form("en"),
    tts:         str        = Form("false"),
    user_id:     str        = Form(""),   # ← new: sent by frontend
):
    try:
        doc_bytes = await document.read()
        if len(doc_bytes) > 50 * 1024 * 1024:
            raise HTTPException(413, "File too large (max 50 MB)")

        filename = document.filename or 'document'
        ext      = filename.rsplit('.', 1)[-1].lower() if '.' in filename else 'txt'
        raw_text = ''

        if ext in ('txt', 'md', 'csv', 'rtf'):
            raw_text = doc_bytes.decode('utf-8', errors='ignore')
        elif ext in ('html', 'htm'):
            html = doc_bytes.decode('utf-8', errors='ignore')
            raw_text = re.sub(r'<[^>]+>', ' ', html)
            raw_text = re.sub(r'\s{2,}', ' ', raw_text)
        elif ext == 'pdf':
            try:
                from pdfminer.high_level import extract_text as pdf_extract
                import io
                raw_text = pdf_extract(io.BytesIO(doc_bytes))
            except ImportError:
                try:
                    import pypdf, io
                    reader = pypdf.PdfReader(io.BytesIO(doc_bytes))
                    raw_text = '\n'.join(p.extract_text() or '' for p in reader.pages)
                except ImportError:
                    raise HTTPException(503, "Install pdfminer.six or pypdf")
        elif ext == 'docx':
            try:
                import docx, io
                doc = docx.Document(io.BytesIO(doc_bytes))
                raw_text = '\n'.join(p.text for p in doc.paragraphs if p.text.strip())
            except ImportError:
                raise HTTPException(503, "Install python-docx")
        else:
            raw_text = doc_bytes.decode('utf-8', errors='ignore')

        raw_text = raw_text.strip()
        if not raw_text:
            raise HTTPException(400, "Could not extract text from document")

        if source_lang in ('auto', ''):
            try:   source_lang = detect(raw_text[:500])
            except: source_lang = 'en'

        paras       = [p.strip() for p in re.split(r'\n{1,}', raw_text) if p.strip()]
        trans_paras = [
            translate_text_api(p, source_lang, target_lang) if source_lang != target_lang else p
            for p in paras
        ]

        # ── save history ──────────────────────────────────────────────────
        if user_id and user_id.isdigit() and int(user_id) > 0:
            sample = '\n'.join(paras[:3])[:1000]
            sample_tr = '\n'.join(trans_paras[:3])[:1000]
            await db_save_translation(int(user_id), source_lang, target_lang,
                                       sample, sample_tr, 'document')

        audio_b64 = None
        if tts.lower() == 'true' and GTTS_AVAILABLE:
            try:
                fid      = uuid.uuid4().hex
                mp3_path = TEMP_DIR / f"doc_{fid}.mp3"
                gTTS(text='\n\n'.join(trans_paras)[:2000],
                     lang=GTTS_LANG_MAP.get(target_lang, target_lang)).save(str(mp3_path))
                audio_b64 = base64.b64encode(mp3_path.read_bytes()).decode()
                mp3_path.unlink(missing_ok=True)
            except Exception as e:
                print(f"DocTTS: {e}")

        return {
            "success": True,
            "original_text": '\n\n'.join(paras),
            "translated_text": '\n\n'.join(trans_paras),
            "paragraphs": paras,
            "translated_paragraphs": trans_paras,
            "source_lang": source_lang,
            "target_lang": target_lang,
            "paragraph_count": len(paras),
            "audio_b64": audio_b64,
            "filename": filename
        }

    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(500, str(e))


# =============================================================================
# TTS + AUDIO SERVE
# =============================================================================

@fastapi_app.post("/api/tts")
async def tts_route(body: TTSBody):
    if not body.text:
        raise HTTPException(400, "Text required")
    if not GTTS_AVAILABLE:
        raise HTTPException(503, "TTS unavailable")
    fname = f"tts_{secrets.token_hex(8)}.mp3"
    gTTS(text=body.text, lang=GTTS_LANG_MAP.get(body.lang, body.lang)).save(str(TEMP_DIR / fname))
    return {"success": True, "audio_url": f"/api/audio/{fname}"}


@fastapi_app.get("/api/audio/{filename}")
async def serve_audio(filename: str):
    fp = TEMP_DIR / filename
    if not fp.exists():
        raise HTTPException(404, "Audio not found")
    return FileResponse(str(fp), media_type="audio/mpeg")


# =============================================================================
# YOUTUBE CAPTIONS
# =============================================================================

def _extract_yt_id(url: str) -> Optional[str]:
    for p in [r'(?:v=|/v/|youtu\.be/|/embed/|/shorts/)([A-Za-z0-9_-]{11})',
              r'^([A-Za-z0-9_-]{11})$']:
        m = re.search(p, url)
        if m: return m.group(1)
    return None

def _sec_to_srt(sec) -> str:
    ms = int(float(sec) * 1000)
    h = ms // 3600000; ms %= 3600000
    m = ms // 60000;   ms %= 60000
    s = ms // 1000;    ms %= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


@fastapi_app.post("/api/youtube-captions")
async def youtube_captions(body: YTCaptionsBody):
    if not YOUTUBE_TRANSCRIPT_AVAILABLE:
        raise HTTPException(503, "pip install youtube-transcript-api")
    vid = _extract_yt_id(body.url.strip())
    if not vid:
        raise HTTPException(400, "Invalid YouTube URL")

    transcript = None
    try:
        avail = YouTubeTranscriptApi.list_transcripts(vid)
        if body.source_lang not in ("auto", ""):
            try: transcript = avail.find_transcript([body.source_lang]).fetch()
            except Exception: pass
        if transcript is None:
            manual    = list(avail._manually_created_transcripts.keys())
            generated = list(avail._generated_transcripts.keys())
            if manual:
                transcript = avail.find_manually_created_transcript(manual).fetch()
            elif generated:
                transcript = avail.find_generated_transcript(generated).fetch()
    except TranscriptsDisabled:
        raise HTTPException(422, "Captions disabled for this video.")
    except NoTranscriptFound:
        raise HTTPException(404, f"No captions found for {vid}.")
    except Exception as e:
        raise HTTPException(502, f"Could not fetch captions: {e}")

    if not transcript:
        raise HTTPException(404, "No caption segments returned.")

    sample = " ".join(s.get('text', '') for s in transcript[:10])
    src    = body.source_lang if body.source_lang not in ("auto", "") else (detect(sample) if sample else "en")
    do_tr  = TRANSLATE_LANG_MAP.get(src, src) != TRANSLATE_LANG_MAP.get(body.target_lang, body.target_lang)

    orig_subs = []; trans_subs = []; srt_o = []; srt_t = []
    for i, seg in enumerate(transcript, 1):
        txt = seg.get('text', '').strip()
        if not txt: continue
        start = float(seg.get('start', 0)); dur = float(seg.get('duration', 2)); end = start + dur
        tr    = translate_text_api(txt, src, body.target_lang) if do_tr else txt
        e     = lambda t: {"text": t, "start": round(start, 3), "end": round(end, 3), "duration": round(dur, 3)}
        orig_subs.append(e(txt)); trans_subs.append(e(tr))
        ts = f"{_sec_to_srt(start)} --> {_sec_to_srt(end)}"
        srt_o.append(f"{i}\n{ts}\n{txt}\n"); srt_t.append(f"{i}\n{ts}\n{tr}\n")

    if not orig_subs:
        raise HTTPException(400, "No usable caption segments.")
    return {
        "success": True, "video_id": vid, "source_lang": src, "target_lang": body.target_lang,
        "segment_count": len(orig_subs), "original_subtitles": orig_subs,
        "translated_subtitles": trans_subs,
        "srt_original": "\n".join(srt_o), "srt_translated": "\n".join(srt_t)
    }


# =============================================================================
# HEALTH / LANGUAGES
# =============================================================================

@fastapi_app.get("/api/health")
async def health():
    return {
        "status": "ok", "version": "3.0.0",
        "features": {
            "speech_recognition":   SPEECH_RECOGNITION_AVAILABLE,
            "translation":          GOOGLETRANS_AVAILABLE or REQUESTS_AVAILABLE,
            "tts":                  GTTS_AVAILABLE,
            "edge_tts":             EDGE_TTS_AVAILABLE,
            "noise_reduction":      NOISEREDUCE_AVAILABLE,
            "socketio":             True,
            "youtube_captions":     YOUTUBE_TRANSCRIPT_AVAILABLE,
        }
    }

@fastapi_app.get("/api/languages")
async def languages():
    return {"languages": [{"code": k} for k in SUPPORTED_LANGS]}


# =============================================================================
# STATIC / SPA FALLBACK
# =============================================================================

_static_dir = Path("static")
if _static_dir.exists():
    fastapi_app.mount("/static", StaticFiles(directory="static"), name="static_files")

@fastapi_app.get("/")
async def root():
    idx = _static_dir / "index.html"
    if idx.exists(): return FileResponse(str(idx))
    return HTMLResponse("<h1>Vox Connect API running — static/ not found.</h1>")

@fastapi_app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    if full_path.startswith(("api/", "socket.io/", "process_")):
        raise HTTPException(404)
    candidate = _static_dir / full_path
    if candidate.exists() and candidate.is_file():
        return FileResponse(str(candidate))
    idx = _static_dir / "index.html"
    if idx.exists(): return FileResponse(str(idx))
    raise HTTPException(404)


# =============================================================================
# SOCKET.IO — MEETING ROOM
# All DB calls use the helper functions above (all awaited, never raise).
# Translation logic mirrors reference app's caption + chat approach exactly.
# =============================================================================

@sio.event
async def connect(sid, environ):
    print(f"[WS] connected: {sid}")

@sio.event
async def disconnect(sid):
    """Clean up any room the sid was in."""
    for code, room in list(MEETING_ROOMS.items()):
        if sid in room.get('participants', {}):
            p = room['participants'].pop(sid, {})
            await db_participant_left(sid)
            await sio.emit('participant-left', {
                'sid':  sid,
                'name': p.get('name', '?'),
                'participant_count': len(room['participants'])
            }, room=code)
            await sio.leave_room(sid, code)
            if not room['participants']:
                MEETING_ROOMS.pop(code, None)
                await db_end_meeting(code)
            break
    print(f"[WS] disconnected: {sid}")


@sio.on('join-meeting')
async def join_meeting(sid, data):
    code     = (data.get('room_code') or '').upper().strip()
    name     = data.get('name', 'Guest')
    lang     = data.get('lang', 'en')
    user_id  = data.get('user_id')          # None for guests
    uid      = int(user_id) if user_id and str(user_id).isdigit() else None

    if not code:
        await sio.emit('error', {'message': 'Invalid meeting code'}, to=sid)
        return

    # Create in-memory room if new
    if code not in MEETING_ROOMS:
        MEETING_ROOMS[code] = {
            'participants': {},
            'host_sid':     sid,
            'created_at':   datetime.now().isoformat()
        }

    room    = MEETING_ROOMS[code]
    is_host = (len(room['participants']) == 0)

    room['participants'][sid] = {
        'name': name, 'lang': lang, 'sid': sid,
        'is_host': is_host, 'mic_on': True, 'cam_on': True,
        'joined_at': datetime.now().isoformat()
    }

    # ── DB: get/create meeting row then save participant ───────────────────
    meeting_db_id = await db_get_or_create_meeting(
        code, uid if is_host else None, name if is_host else '')
    if meeting_db_id:
        await db_save_participant(meeting_db_id, uid, sid, name, lang)

    await sio.enter_room(sid, code)

    existing = [
        {'sid': s, 'name': p['name'], 'lang': p['lang']}
        for s, p in room['participants'].items() if s != sid
    ]

    await sio.emit('meeting-joined', {
        'room_code':         code,
        'sid':               sid,
        'is_host':           is_host,
        'participants':      existing,
        'participant_count': len(room['participants'])
    }, to=sid)

    await sio.emit('participant-joined', {
        'sid':               sid,
        'name':              name,
        'lang':              lang,
        'participant_count': len(room['participants'])
    }, room=code, skip_sid=sid)

    print(f"[Meeting] {name} joined {code} (total: {len(room['participants'])})")


@sio.on('leave-meeting')
async def leave_meeting(sid, data):
    code = (data.get('room_code') or '').upper()
    room = MEETING_ROOMS.get(code, {})
    p    = room.get('participants', {}).pop(sid, {})

    await db_participant_left(sid)
    await sio.leave_room(sid, code)
    await sio.emit('participant-left', {
        'sid':               sid,
        'name':              p.get('name', '?'),
        'participant_count': len(room.get('participants', {}))
    }, room=code)

    if not room.get('participants'):
        MEETING_ROOMS.pop(code, None)
        await db_end_meeting(code)


@sio.on('webrtc-offer')
async def webrtc_offer(sid, data):
    await sio.emit('webrtc-offer', {
        'offer': data.get('offer'), 'from_sid': sid, 'from_name': data.get('from_name', '?')
    }, to=data.get('target'))

@sio.on('webrtc-answer')
async def webrtc_answer(sid, data):
    await sio.emit('webrtc-answer',
                   {'answer': data.get('answer'), 'from_sid': sid},
                   to=data.get('target'))

@sio.on('webrtc-ice-candidate')
async def ice_candidate(sid, data):
    await sio.emit('webrtc-ice-candidate',
                   {'candidate': data.get('candidate'), 'from_sid': sid},
                   to=data.get('target'))


@sio.on('caption-broadcast')
async def caption_broadcast(sid, data):
    """
    Core caption logic — ported directly from reference useSpeechRecognition.ts:
      • translateText(final, targetLanguage, 'en') for every peer
      • Each peer gets their own target language
      • Original + translated text sent back via caption-received
    """
    code    = (data.get('room_code') or '').upper()
    text    = (data.get('text') or '').strip()
    src     = data.get('source_lang', 'en') or 'en'
    speaker = data.get('speaker_name', 'Someone')

    if not text:
        return

    participants = dict(MEETING_ROOMS.get(code, {}).get('participants', {}))
    if not participants:
        # No room yet — bounce back to sender only
        await sio.emit('caption-received', {
            'original': text, 'translated': text,
            'source_lang': src, 'target_lang': src,
            'speaker_name': speaker, 'is_self': True
        }, to=sid)
        return

    for peer_sid, peer_info in participants.items():
        is_self = (peer_sid == sid)
        tgt     = peer_info.get('lang', 'en')

        # Translate: same logic as reference translateText(final, targetLanguage, sourceLang)
        try:
            if src == tgt or src.split('-')[0] == tgt.split('-')[0]:
                translated = text
            else:
                translated = translate_text_api(text, src, tgt)
        except Exception:
            translated = text

        await sio.emit('caption-received', {
            'original':     text,
            'translated':   translated,
            'source_lang':  src,
            'target_lang':  tgt,
            'speaker_name': speaker,
            'is_self':      is_self,
        }, to=peer_sid)


@sio.on('chat-message')
async def chat_message(sid, data):
    """
    Core chat logic — ported directly from reference ChatPanel.tsx:
      • Auto-translate each incoming message to each participant's language
      • translateText(msg.text, translationLang, 'en') per peer
      • Save message to DB
    """
    code    = (data.get('room_code') or '').upper()
    message = (data.get('message') or '').strip()
    sender  = data.get('sender_name', '?')
    src     = data.get('source_lang', 'en') or 'en'

    if not message or code not in MEETING_ROOMS:
        return

    ts           = datetime.now().strftime('%H:%M')
    participants = dict(MEETING_ROOMS[code].get('participants', {}))

    # ── save to DB ─────────────────────────────────────────────────────────
    try:
        async with aiosqlite.connect(DATABASE_PATH) as db:
            db.row_factory = aiosqlite.Row
            cur = await db.execute('SELECT id FROM meetings WHERE code = ?', (code,))
            mrow = await cur.fetchone()     # ← awaited
            if mrow:
                await db_save_chat_message(int(mrow['id']), sid, sender, message, src)
    except Exception as e:
        print(f"[DB] chat_message lookup error: {e}")

    # ── translate and emit per peer ────────────────────────────────────────
    for peer_sid, peer_info in participants.items():
        is_self = (peer_sid == sid)
        tgt     = peer_info.get('lang', 'en')

        try:
            if src == tgt or src.split('-')[0] == tgt.split('-')[0]:
                translated = message
            else:
                translated = translate_text_api(message, src, tgt)
        except Exception:
            translated = message

        await sio.emit('chat-message-received', {
            'message':     message,
            'translated':  translated,
            'sender_name': sender,
            'source_lang': src,
            'target_lang': tgt,
            'timestamp':   ts,
            'is_self':     is_self,
        }, to=peer_sid)


@sio.on('participant-state')
async def participant_state(sid, data):
    code = (data.get('room_code') or '').upper()

    if code in MEETING_ROOMS and sid in MEETING_ROOMS[code]['participants']:
        updates = {
            'mic_on': data.get('mic_on', True),
            'cam_on': data.get('cam_on', True)
        }
        if data.get('lang'):
            updates['lang'] = data['lang']
            # Update DB language preference
            try:
                async with aiosqlite.connect(DATABASE_PATH) as db:
                    await db.execute(
                        '''UPDATE meeting_participants
                           SET participant_lang = ?
                           WHERE socket_sid = ? AND left_at IS NULL''',
                        (data['lang'], sid))
                    await db.commit()
            except Exception:
                pass
        MEETING_ROOMS[code]['participants'][sid].update(updates)

    await sio.emit('participant-state-changed', {
        'sid':     sid,
        'mic_on':  data.get('mic_on', True),
        'cam_on':  data.get('cam_on', True),
        'lang':    data.get('lang'),
    }, room=code, skip_sid=sid)


# =============================================================================
# ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    import uvicorn
    port  = int(os.environ.get('PORT', 7860))
    debug = os.environ.get('DEBUG', 'false').lower() == 'true'
    print(f"""
========================================================
   Vox Connect 3.0 - FastAPI + aiosqlite + Socket.IO
========================================================
  Speech     : {'OK' if SPEECH_RECOGNITION_AVAILABLE else 'MISSING - pip install SpeechRecognition'}
  Translate  : {'OK' if (GOOGLETRANS_AVAILABLE or REQUESTS_AVAILABLE) else 'MISSING - pip install googletrans==4.0.0rc1'}
  TTS gTTS   : {'OK' if GTTS_AVAILABLE else 'MISSING - pip install gTTS'}
  Edge TTS   : {'OK' if EDGE_TTS_AVAILABLE else 'MISSING - pip install edge-tts'}
  YouTube    : {'OK' if YOUTUBE_TRANSCRIPT_AVAILABLE else 'MISSING - pip install youtube-transcript-api'}
  Static     : {'OK' if _static_dir.exists() else 'MISSING - put index.html in ./static/'}
""")
    # Pass "app:app" (the socketio.ASGIApp wrapper), NOT "app:fastapi_app"
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=debug, log_level="info")