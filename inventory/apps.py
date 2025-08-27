from django.apps import AppConfig


class InventoryConfig(AppConfig):
    default_app_field = 'django.db.models.BigAutoField'
    name = 'inventory'

    def ready(self):
        from . import signals  # noqa
