
import os
import certifi
from pymongo import MongoClient

mongodb_uri = os.getenv("MONGODB_URI")
if not mongodb_uri:
    raise RuntimeError("MONGODB_URI is missing from the root .env file.")

mongo_options = {
    "serverSelectionTimeoutMS": int(
        os.getenv("MONGODB_SERVER_SELECTION_TIMEOUT_MS", "15000")
    ),
    "tz_aware": True,
    "connect": False,
}

if mongodb_uri.lower().startswith("mongodb+srv://"):
    mongo_options.update({
        "tls": True,
        "tlsAllowInvalidCertificates": False,
        "tlsAllowInvalidHostnames": False,
        "tlsCAFile": certifi.where(),
    })

client = MongoClient(mongodb_uri, **mongo_options)


db = client[os.getenv("MONGODB_DATABASE", "teachmate_ai")]


def check_mongodb_connection():
    try:
        client.admin.command("ping")
        return True
    except Exception:
        return False
