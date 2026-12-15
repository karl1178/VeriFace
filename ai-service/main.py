from asyncio import Lock
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

MODEL = "sface-2021dec"
MODELS = Path(__file__).resolve().parent / "models"
detector = cv2.FaceDetectorYN.create(
    str(MODELS / "face_detection_yunet_2023mar.onnx"),
    "",
    (320, 320),
    score_threshold=0.85,
)
recognizer = cv2.FaceRecognizerSF.create(
    str(MODELS / "face_recognition_sface_2021dec.onnx"), ""
)
app = FastAPI()
model_lock = Lock()


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL}


@app.post("/extract-feature")
async def extract_face(image: UploadFile = File(...)):
    contents = await image.read()
    async with model_lock:
        return await run_in_threadpool(extract_feature, contents)


def extract_feature(contents: bytes):
    frame = cv2.imdecode(np.frombuffer(contents, np.uint8), cv2.IMREAD_COLOR) if contents else None
    if frame is None:
        raise HTTPException(status_code=400, detail="File gambar tidak valid atau rusak.")

    height, width = frame.shape[:2]
    scale = min(1, 960 / max(width, height))
    if scale < 1:
        size = (max(1, round(width * scale)), max(1, round(height * scale)))
        frame = cv2.resize(frame, size, interpolation=cv2.INTER_AREA)
    detector.setInputSize((frame.shape[1], frame.shape[0]))
    _, faces = detector.detect(frame)
    if faces is None or len(faces) == 0:
        return {"status": "error", "message": "Wajah tidak ditemukan di foto"}
    if len(faces) > 1:
        return {"status": "error", "message": "Pastikan hanya satu wajah terlihat di foto."}

    aligned = recognizer.alignCrop(frame, faces[0])
    feature = recognizer.feature(aligned).ravel()
    norm = np.linalg.norm(feature)
    if not np.isfinite(norm) or norm == 0:
        return {"status": "error", "message": "Gagal membaca wajah. Ambil foto kembali."}
    return {"status": "success", "model": MODEL, "feature": (feature / norm).tolist()}
