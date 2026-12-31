import io
import logging
from threading import Lock
from typing import Dict, List, Optional, Tuple

import numpy as np

from app.config import get_settings

logger = logging.getLogger(__name__)

_encoder_lock = Lock()
_voice_encoder = None


def load_voice_encoder():
    """Lazy-load Resemblyzer VoiceEncoder singleton."""
    global _voice_encoder
    if _voice_encoder is None:
        with _encoder_lock:
            if _voice_encoder is None:
                from resemblyzer import VoiceEncoder
                _voice_encoder = VoiceEncoder()
    return _voice_encoder


def get_voice_embedding(audio_bytes: bytes) -> Optional[List[float]]:
    """Extract a speaker embedding from raw audio bytes (wav/webm/ogg/mp3)."""
    try:
        import librosa
        from resemblyzer import preprocess_wav

        encoder = load_voice_encoder()
        audio, _sr = librosa.load(io.BytesIO(audio_bytes), sr=16000)
        if audio is None or len(audio) == 0:
            return None
        wav = preprocess_wav(audio)
        embedding = encoder.embed_utterance(wav)
        return embedding.tolist()
    except Exception as exc:
        logger.exception("Voice embedding error: %s", exc)
        return None


def identify_speaker(
    new_embedding: Optional[np.ndarray],
    candidates_dict: Dict[int, List[float]],
    threshold: Optional[float] = None,
) -> Tuple[Optional[int], float]:
    """Match an utterance embedding against candidate voice embeddings via dot product."""
    if threshold is None:
        threshold = get_settings().voice_match_threshold
    if new_embedding is None or not candidates_dict:
        return None, 0.0

    best_sid: Optional[int] = None
    best_score = -1.0

    for sid, stored_embedding in candidates_dict.items():
        if stored_embedding:
            similarity = float(np.dot(new_embedding, np.array(stored_embedding, dtype=np.float64)))
            if similarity > best_score:
                best_score = similarity
                best_sid = int(sid)

    if best_score >= threshold:
        return best_sid, round(best_score, 4)

    return None, round(best_score, 4)


def process_bulk_audio(
    audio_bytes: bytes,
    candidates_dict: Dict[int, List[float]],
    threshold: Optional[float] = None,
) -> Dict[int, float]:
    """
    Split classroom recording by silence and identify each speaking segment.
    Preserves original SnapClass defaults (sr=16000, top_db=30, min_duration=0.5s, threshold=0.65).
    """
    settings = get_settings()
    if threshold is None:
        threshold = settings.voice_match_threshold

    try:
        import librosa
        from resemblyzer import preprocess_wav

        encoder = load_voice_encoder()
        audio, sr = librosa.load(io.BytesIO(audio_bytes), sr=16000)
        if audio is None or len(audio) == 0:
            return {}

        segments = librosa.effects.split(audio, top_db=settings.voice_split_top_db)
        identified_results: Dict[int, float] = {}

        for start, end in segments:
            if (end - start) < sr * settings.voice_min_segment_sec:
                continue
            segment_audio = audio[start:end]
            wav = preprocess_wav(segment_audio)
            embedding = encoder.embed_utterance(wav)
            sid, score = identify_speaker(embedding, candidates_dict, threshold)
            if sid is not None:
                if sid not in identified_results or score > identified_results[sid]:
                    identified_results[sid] = score

        return identified_results
    except Exception as exc:
        logger.exception("Bulk voice processing error: %s", exc)
        return {}


def is_voice_ml_available() -> bool:
    try:
        import librosa  # noqa: F401
        import resemblyzer  # noqa: F401
        return True
    except ImportError:
        return False
