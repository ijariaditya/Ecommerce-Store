# backend/shop/views_auth.py
from django.contrib.auth.models import User
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status

@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):
    """
    Expected JSON: { "username": "...", "password": "...", "email": "..." }
    """
    data = request.data
    username = data.get("username")
    password = data.get("password")
    email = data.get("email", "")

    if not username or not password:
        return Response({"detail": "username and password required"}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(username=username).exists():
        return Response({"detail": "username already taken"}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(username=username, email=email, password=password)
    return Response({"detail": "user created"}, status=status.HTTP_201_CREATED)
