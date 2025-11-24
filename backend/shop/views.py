# backend/shop/views.py
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated,AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404

from .models import Product, Category, Order,OrderItem,Cart,CartItem
from .serializers import ProductSerializer, CategorySerializer, OrderSerializer,CartItemSerializer,CartSerializer,OrderCreateItemSerializer,OrderCreateSerializer,OrderItemSerializer

# -------------------------
# Category: list & create
# -------------------------
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def category_list_create(request):
    if request.method == "GET":
        qs = Category.objects.all()
        serializer = CategorySerializer(qs, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    serializer = CategorySerializer(data=request.data, context={"request": request})
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# -------------------------
# Category detail
# -------------------------
@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def category_detail(request, pk):
    obj = get_object_or_404(Category, pk=pk)
    if request.method == "GET":
        serializer = CategorySerializer(obj, context={"request": request})
        return Response(serializer.data)
    if request.method in ("PUT", "PATCH"):
        serializer = CategorySerializer(obj, data=request.data, partial=(request.method == "PATCH"))
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    obj.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# -------------------------
# Product: list & create
# -------------------------
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def product_list_create(request):
    if request.method == "GET":
        qs = Product.objects.filter(active=True)
        serializer = ProductSerializer(qs, many=True, context={"request": request})
        return Response(serializer.data)

    serializer = ProductSerializer(data=request.data, context={"request": request})
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# -------------------------
# Product detail
# -------------------------
@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def product_detail(request, pk):
    obj = get_object_or_404(Product, pk=pk)
    if request.method == "GET":
        serializer = ProductSerializer(obj, context={"request": request})
        return Response(serializer.data)
    if request.method in ("PUT", "PATCH"):
        serializer = ProductSerializer(obj, data=request.data, partial=(request.method == "PATCH"))
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    obj.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# -------------------------
# Order: list & create
# -------------------------
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def order_list_create(request):
    if request.method == "GET":
        # Users can only see their own orders
        orders = Order.objects.filter(user=request.user) if request.user.is_authenticated else []
        serializer = OrderSerializer(orders, many=True, context={"request": request})
        return Response(serializer.data)

    # POST: create new order for the logged-in user
    data = request.data.copy()
    data["user"] = request.user.id  # assign user automatically
    serializer = OrderSerializer(data=data, context={"request": request})
    if serializer.is_valid():
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# -------------------------
# Order detail
# -------------------------
@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def order_detail(request, pk):
    order = get_object_or_404(Order, pk=pk, user=request.user)
    if request.method == "GET":
        serializer = OrderSerializer(order, context={"request": request})
        return Response(serializer.data)
    if request.method in ("PUT", "PATCH"):
        serializer = OrderSerializer(order, data=request.data, partial=(request.method == "PATCH"))
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    order.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)




# -------------------------
# Cart helpers
# -------------------------
def _get_or_create_cart_for_request(request):
    """
    If user authenticated -> cart bound to user.
    Else -> cart bound to session_key passed in body or query param.
    If no session_key provided, generate one and return the created cart.
    """
    if request.user and request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
    else:
        session_key = request.data.get("session_key") or request.query_params.get("session_key")
        if not session_key:
            import uuid
            session_key = str(uuid.uuid4())
        cart, _ = Cart.objects.get_or_create(session_key=session_key)
    return cart


# -------------------------
# Cart endpoints (token-only)
# -------------------------
@api_view(["GET"])
@permission_classes([IsAuthenticated])  # if you're using token-only cart
def cart_detail(request):
    cart = _get_or_create_cart_for_request(request)
    # use the CartItemSerializer to return only the items
    from .serializers import CartItemSerializer
    items = cart.items.select_related('product').all()
    serializer = CartItemSerializer(items, many=True, context={"request": request})
    return Response(serializer.data)



@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cart_add_item(request):
    """
    Authenticated only. Body:
      { "product_id": 1, "quantity": 2 }
    """
    cart = _get_or_create_cart_for_request(request)

    product_id = request.data.get("product_id")
    if product_id is None:
        return Response({"detail": "product_id is required"}, status=status.HTTP_400_BAD_REQUEST)
    try:
        product_id = int(product_id)
    except (TypeError, ValueError):
        return Response({"detail": "product_id must be an integer"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        qty = int(request.data.get("quantity", 1))
    except (TypeError, ValueError):
        return Response({"detail":"quantity must be an integer"}, status=status.HTTP_400_BAD_REQUEST)
    if qty <= 0:
        return Response({"detail":"quantity must be >= 1"}, status=status.HTTP_400_BAD_REQUEST)

    product = get_object_or_404(Product, pk=product_id)

    item, created = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": qty})
    if not created:
        item.quantity = item.quantity + qty
        item.save()

    cart.refresh_from_db()
    payload = CartSerializer(cart, context={"request": request}).data
    payload["cart_id"] = cart.id
    payload["debug_items"] = [{"product_id": ci.product_id, "qty": ci.quantity, "cart_item_id": ci.id} for ci in cart.items.all()]
    return Response(payload, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cart_update_item(request):
    """
    Body: { "cart_item_id": 2, "quantity": 3 }
    Returns updated cart snapshot (items + debug_items).
    """
    cart = _get_or_create_cart_for_request(request)

    cart_item_id = request.data.get("cart_item_id")
    if cart_item_id is None:
        return Response({"detail":"cart_item_id is required"}, status=status.HTTP_400_BAD_REQUEST)
    try:
        cart_item_id = int(cart_item_id)
    except (TypeError, ValueError):
        return Response({"detail":"cart_item_id must be an integer"}, status=status.HTTP_400_BAD_REQUEST)

    qty = request.data.get("quantity")
    if qty is None:
        return Response({"detail":"quantity is required"}, status=status.HTTP_400_BAD_REQUEST)
    try:
        qty = int(qty)
    except (TypeError, ValueError):
        return Response({"detail":"quantity must be an integer"}, status=status.HTTP_400_BAD_REQUEST)

    # Ensure the cart_item belongs to this user's cart
    try:
        item = CartItem.objects.get(pk=cart_item_id, cart=cart)
    except CartItem.DoesNotExist:
        return Response({"detail":"cart_item not found in your cart"}, status=status.HTTP_404_NOT_FOUND)

    # optional: prevent quantity exceeding inventory
    if item.product.inventory is not None and qty > item.product.inventory:
        return Response({"detail": f"quantity exceeds inventory ({item.product.inventory})"}, status=status.HTTP_400_BAD_REQUEST)

    if qty <= 0:
        item.delete()
    else:
        item.quantity = qty
        item.save()

    # return updated cart snapshot
    cart.refresh_from_db()
    items_ser = CartItemSerializer(cart.items.select_related('product').all(), many=True, context={"request": request}).data
    return Response({
        "cart_id": cart.id,
        "items": items_ser,
        "debug_items": [{"cart_item_id": ci.id, "product_id": ci.product_id, "qty": ci.quantity} for ci in cart.items.all()]
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cart_clear(request):
    cart = _get_or_create_cart_for_request(request)
    cart.items.all().delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def checkout_from_cart(request):
    """
    Authenticated-only checkout. Body may include full_name, email, address (optional).
    Returns created order data on success, or helpful debug info on failure.
    """
    cart = _get_or_create_cart_for_request(request)
    items = cart.items.select_related('product').all()

    if not items:
        # helpful debug when cart empty
        existing = [
            {"cart_id": c.id, "user_id": getattr(c.user, "id", None), "items": c.items.count()}
            for c in Cart.objects.all()
        ]
        return Response({
            "detail":"Cart is empty.",
            "your_cart_id": getattr(cart, "id", None),
            "all_carts": existing
        }, status=status.HTTP_400_BAD_REQUEST)

    # Build order payload
    order_payload = {
        "full_name": request.data.get("full_name", request.user.username),
        "email": request.data.get("email", request.user.email if hasattr(request.user, "email") else ""),
        "address": request.data.get("address", ""),
        "items": [{"product_id": ci.product.id, "quantity": ci.quantity} for ci in items]
    }

    serializer = OrderCreateSerializer(data=order_payload, context={"request": request})
    if serializer.is_valid():
        order = serializer.save()
        # clear cart after successful order
        cart.items.all().delete()
        from .serializers import OrderSerializer as FullOrderSerializer
        full = FullOrderSerializer(order, context={"request": request})
        return Response({"order": full.data, "message":"Order created successfully"}, status=status.HTTP_201_CREATED)

    # if validation fails, return errors & debug items
    return Response({
        "errors": serializer.errors,
        "payload_submitted": order_payload,
        "debug_items": [{"product_id": ci.product_id, "qty": ci.quantity} for ci in items]
    }, status=status.HTTP_400_BAD_REQUEST)



# ---------- order list/create: use OrderCreateSerializer for POST ----------
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def order_list_create(request):
    if request.method == "GET":
        # Users can only see their own orders
        orders = Order.objects.filter(user=request.user).order_by("-created_at") if request.user.is_authenticated else Order.objects.none()
        serializer = OrderSerializer(orders, many=True, context={"request": request})
        return Response(serializer.data)

    # For POST, accept items as product_id + quantity; use OrderCreateSerializer
    serializer = OrderCreateSerializer(data=request.data, context={"request": request})
    if serializer.is_valid():
        order = serializer.save()
        from .serializers import OrderSerializer as FullOrderSerializer
        full = FullOrderSerializer(order, context={"request": request})
        return Response(full.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ---------- pay order (keeps behaviour you implemented) ----------
@api_view(["POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def pay_order(request, pk):
    order = get_object_or_404(Order, pk=pk)
    if order.paid:
        return Response({"detail":"Order already paid."}, status=status.HTTP_200_OK)
    # You might want to restrict paying only to owner or staff:
    if order.user and request.user.is_authenticated and order.user != request.user and not request.user.is_staff:
        return Response({"detail":"Not allowed to pay this order"}, status=status.HTTP_403_FORBIDDEN)
    order.paid = True
    order.status = "processing"
    order.save()
    from .serializers import OrderSerializer as FullOrderSerializer
    return Response({"detail":"Payment accepted", "order": FullOrderSerializer(order, context={"request": request}).data}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):
    username = request.data.get("username")
    password = request.data.get("password")
    email = request.data.get("email", "")
    if not username or not password:
        return Response({"detail":"username and password required"}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(username=username).exists():
        return Response({"detail":"username already taken"}, status=status.HTTP_400_BAD_REQUEST)
    User.objects.create_user(username=username, email=email, password=password)
    return Response({"detail":"user created"}, status=status.HTTP_201_CREATED)


