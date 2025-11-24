# show_urls_source.py
import os, importlib, inspect, traceback

# point to your settings
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

try:
    import django
    django.setup()                # <<-- important: initialize Django before importing admin/urls
    m = importlib.import_module('backend.urls')
    print("backend.urls loaded from:", m.__file__)
    print("\n--- Source of backend.urls ---\n")
    print(inspect.getsource(m))
except Exception:
    traceback.print_exc()
