import logging
import sys

from django.conf import settings

from django.apps import AppConfig

logger = logging.getLogger(__name__)


class LectureManagementConfig(AppConfig):
    name = 'lecture_management'

    def ready(self):
        if "test" in sys.argv:
            return
        if not getattr(settings, "MONGODB_AUTO_INDEXES", True):
            return

        from .services.database import initialize_mongodb_indexes

        result = initialize_mongodb_indexes()
        if isinstance(result, Exception):
            logger.warning(
                "MongoDB index initialization unavailable: %s",
                type(result).__name__,
            )
