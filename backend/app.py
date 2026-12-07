import os

# Memory and CPU optimization: set before importing TensorFlow
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["TF_NUM_INTRAOP_THREADS"] = "1"
os.environ["TF_NUM_INTEROP_THREADS"] = "1"

from flask import Flask, jsonify, request, send_from_directory, url_for
from flask_cors import CORS
from werkzeug.utils import secure_filename

import uuid
import numpy as np
import tensorflow as tf

from PIL import Image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {
        "origins": "https://roadsafe-ai-oaja.netlify.app"
    }
})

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
# 2. TENSORFLOW RESOURCE OPTIMIZATION
# ==========================================

tf.config.threading.set_intra_op_parallelism_threads(1)
tf.config.threading.set_inter_op_parallelism_threads(1)

print("Loading RoadSafe AI model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("RoadSafe AI model loaded successfully!")


# ==========================================
# 3. IMAGE PREPROCESSING AND PREDICTION
# ==========================================

def predict_road_damage(image_path):

    with Image.open(image_path) as img:
        image = img.convert("RGB")
        image = image.resize((224, 224))

    image_array = np.asarray(
        image,
        dtype=np.float32
    )

    image_array = preprocess_input(image_array)

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    # Direct inference instead of model.predict()
    predictions = model(
        image_array,
        training=False
    ).numpy()[0]

    results = {}

    for category, score in zip(CATEGORIES, predictions):
        results[category] = round(
            float(score) * 100,
            2
        )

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
        "model_loaded": model is not None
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

    try:

        image.save(image_path)

        ai_result = predict_road_damage(image_path)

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

    except Exception as error:

        print("Image upload/prediction error:", repr(error))

        return jsonify({
            "status": "error",
            "message": "Image uploaded, but AI prediction failed."
        }), 500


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
        host="0.0.0.0",
        port=5000,
        debug=False
    )