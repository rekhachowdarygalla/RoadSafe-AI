from flask import Flask, jsonify, request, send_from_directory, url_for
from flask_cors import CORS
from werkzeug.utils import secure_filename

import os
import uuid
import numpy as np
import tensorflow as tf

from PIL import Image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


app = Flask(__name__)
CORS(app)


# ==========================================
# 1. CONFIGURATION
# ==========================================

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

MODEL_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "RoadSafe_AI_Model.keras"
)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg"}

CATEGORIES = [
    "Cracks",
    "Damaged Asphalt",
    "Open Manhole",
    "Potholes",
    "Water Filled Potholes"
]

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ==========================================
# 2. LOAD TRAINED AI MODEL
# ==========================================

print("Loading RoadSafe AI model...")

model = tf.keras.models.load_model(MODEL_PATH)

print("RoadSafe AI model loaded successfully!")


# ==========================================
# 3. IMAGE PREPROCESSING AND PREDICTION
# ==========================================

def predict_road_damage(image_path):

    image = Image.open(image_path).convert("RGB")

    image = image.resize((224, 224))

    image_array = np.array(image, dtype=np.float32)

    image_array = preprocess_input(image_array)

    image_array = np.expand_dims(image_array, axis=0)

    predictions = model.predict(image_array, verbose=0)[0]

    results = {}

    for category, score in zip(CATEGORIES, predictions):

        results[category] = round(float(score) * 100, 2)

    highest_category = max(
        results,
        key=results.get
    )

    return {
        "predictions": results,
        "highest_scoring_category": highest_category
    }


# ==========================================
# 4. CHECK ALLOWED IMAGE EXTENSIONS
# ==========================================

def allowed_file(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_EXTENSIONS
    )


# ==========================================
# 5. HOME ROUTE
# ==========================================

@app.route("/")
def home():

    return "Welcome to RoadSafe AI Backend!"


# ==========================================
# 6. HEALTH CHECK
# ==========================================

@app.route("/api/health")
def health():

    return jsonify({
        "status": "success",
        "message": "RoadSafe AI Backend is running!",
        "model_loaded": True
    })


# ==========================================
# 7. SERVE UPLOADED ROAD IMAGES
# ==========================================

@app.route("/uploads/<filename>")
def uploaded_file(filename):

    return send_from_directory(
        app.config["UPLOAD_FOLDER"],
        filename
    )


# ==========================================
# 8. IMAGE UPLOAD AND AI PREDICTION
# ==========================================

@app.route("/api/upload", methods=["POST"])
def upload_image():

    if "image" not in request.files:

        return jsonify({
            "status": "error",
            "error": "No image uploaded"
        }), 400

    image = request.files["image"]

    if image.filename == "":

        return jsonify({
            "status": "error",
            "error": "No file selected"
        }), 400

    if not allowed_file(image.filename):

        return jsonify({
            "status": "error",
            "error": "Only JPG, JPEG and PNG images are allowed"
        }), 400

    if image.mimetype not in ("image/jpeg", "image/png"):

        return jsonify({
            "status": "error",
            "error": "Invalid image type"
        }), 400

    original_filename = secure_filename(image.filename)

    extension = original_filename.rsplit(".", 1)[1].lower()

    filename = f"{uuid.uuid4().hex}.{extension}"

    image_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        filename
    )

    image.save(image_path)

    try:

        ai_result = predict_road_damage(image_path)

    except Exception as error:

        print("AI prediction error:", error)

        return jsonify({
            "status": "error",
            "message": "Image uploaded, but AI prediction failed."
        }), 500

    image_url = url_for(
        "uploaded_file",
        filename=filename,
        _external=True
    )

    return jsonify({

        "status": "success",

        "message": "Road image uploaded and analyzed successfully!",

        "filename": filename,

        "image_url": image_url,

        "ai_result": ai_result

    }), 200


# ==========================================
# 9. HANDLE LARGE FILE ERRORS
# ==========================================

@app.errorhandler(413)
def file_too_large(error):

    return jsonify({
        "status": "error",
        "error": "Image size must be less than 10 MB"
    }), 413


# ==========================================
# 10. RUN FLASK SERVER
# ==========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )