import gc
from io import BytesIO
from threading import Lock
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageOps

from app.config import get_settings
from app.database import get_all_students

_dlib_lock = Lock()
_dlib_models: Optional[Tuple[Any, Any, Any]] = None

_clf_lock = Lock()
_trained_model_cache: Optional[Dict[str, Any] | int] = None


def decode_image_bytes(image_bytes: bytes, max_dim: int = 800) -> np.ndarray:
    """Decode uploaded image bytes to an RGB uint8 numpy array (EXIF-aware, resized for low RAM)."""
    img = Image.open(BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    return np.array(img)


def load_dlib_models():
    """Lazy-load dlib frontal face detector, shape predictor, and ResNet face recognition model."""
    global _dlib_models
    if _dlib_models is None:
        with _dlib_lock:
            if _dlib_models is None:
                import dlib
                import face_recognition_models

                detector = dlib.get_frontal_face_detector()
                sp = dlib.shape_predictor(face_recognition_models.pose_predictor_model_location())
                facerec = dlib.face_recognition_model_v1(
                    face_recognition_models.face_recognition_model_location()
                )
                _dlib_models = (detector, sp, facerec)
    return _dlib_models


def get_face_embeddings(image_np: np.ndarray) -> List[np.ndarray]:
    """Extract 128-d dlib face descriptors for every detected face in an RGB image."""
    detector, sp, facerec = load_dlib_models()
    faces = detector(image_np, 0)
    encodings: List[np.ndarray] = []
    for face in faces:
        shape = sp(image_np, face)
        face_descriptor = facerec.compute_face_descriptor(image_np, shape, 1)
        encodings.append(np.array(face_descriptor, dtype=np.float64))
    gc.collect()
    return encodings


def get_trained_model(force_reload: bool = False):
    """Fit a linear SVC classifier on all stored student face embeddings (matches original logic)."""
    global _trained_model_cache
    if _trained_model_cache is not None and not force_reload:
        return _trained_model_cache

    with _clf_lock:
        if _trained_model_cache is not None and not force_reload:
            return _trained_model_cache

        from sklearn.svm import SVC

        X: List[np.ndarray] = []
        y: List[int] = []

        student_db = get_all_students()
        if not student_db:
            return None

        for student in student_db:
            embedding = student.get("face_embedding")
            if embedding:
                X.append(np.array(embedding, dtype=np.float64))
                y.append(int(student["student_id"]))

        if len(X) == 0:
            return None

        clf = None
        if len(set(y)) >= 2:
            clf = SVC(kernel="linear", probability=True, class_weight="balanced")
            try:
                clf.fit(X, y)
            except ValueError:
                clf = None

        _trained_model_cache = {"clf": clf, "X": X, "y": y}
        return _trained_model_cache


def train_classifier() -> bool:
    """Clear cache and retrain the SVM classifier from Supabase student records."""
    global _trained_model_cache
    with _clf_lock:
        _trained_model_cache = None
    model_data = get_trained_model(force_reload=True)
    return bool(model_data)


def predict_attendance(image_np: np.ndarray) -> Tuple[Dict[int, bool], List[int], int]:
    """
    Detect faces in `image_np` and match against stored student embeddings.
    Returns (detected_student_ids_map, all_student_ids, total_faces_detected).
    Preserves the exact Euclidean distance threshold (default 0.6) from original SnapClass.
    """
    settings = get_settings()
    encodings = get_face_embeddings(image_np)
    detected_students: Dict[int, bool] = {}

    model_data = get_trained_model()
    if not model_data:
        return detected_students, [], len(encodings)

    clf = model_data["clf"]
    X_train = model_data["X"]
    y_train = model_data["y"]
    all_students = sorted(list(set(y_train)))
    resemblance_threshold = settings.face_match_threshold

    for encoding in encodings:
        if len(all_students) >= 2 and clf is not None:
            predicted_id = int(clf.predict([encoding])[0])
        else:
            predicted_id = int(all_students[0])

        student_embedding = X_train[y_train.index(predicted_id)]
        best_match_score = float(np.linalg.norm(student_embedding - encoding))

        if best_match_score <= resemblance_threshold:
            detected_students[predicted_id] = True

    return detected_students, all_students, len(encodings)


def is_face_ml_available() -> bool:
    try:
        import dlib  # noqa: F401
        import face_recognition_models  # noqa: F401
        import sklearn  # noqa: F401
        return True
    except ImportError:
        return False
