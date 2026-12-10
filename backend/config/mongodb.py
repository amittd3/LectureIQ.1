
import os
from pymongo import MongoClient

client = MongoClient(
    os.getenv("MONGODB_URI"),
    serverSelectionTimeoutMS=15000,
    tz_aware=True,
)


db = client[os.getenv("MONGODB_DATABASE", "teachmate_ai")]


def check_mongodb_connection():
    try:
        client.admin.command("ping")
        return True
    except Exception as error:
        print(f"MongoDB connection failed: {error}")
        return False
