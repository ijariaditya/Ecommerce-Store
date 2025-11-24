# print_urls.py
import os, traceback
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

try:
    import django
    django.setup()
    from django.urls import get_resolver

    def walk(patterns, prefix=''):
        for p in patterns:
            try:
                pat = str(p.pattern)
            except Exception:
                pat = repr(p)
            name = getattr(p, 'name', '')
            print(f"{prefix}{pat}    name={name}")
            if hasattr(p, 'url_patterns'):
                walk(p.url_patterns, prefix + pat)

    walk(get_resolver(None).url_patterns)

except Exception:
    traceback.print_exc()
