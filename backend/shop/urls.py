# backend/backend/urls.py
from django.contrib import admin
from django.urls import path, include
from rest_framework import routers
# from shop.views import CategoryViewSet, ProductViewSet, OrderViewSet
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from django.conf import settings
from django.conf.urls.static import static
from .views import (
    product_list_create, product_detail,
    category_list_create, category_detail,
    order_list_create,pay_order, order_detail,cart_add_item,checkout_from_cart,cart_clear,cart_detail,cart_update_item,register_user)

# router = routers.DefaultRouter()
# router.register(r'categories', CategoryViewSet, basename='category')
# router.register(r'products', ProductViewSet, basename='product')
# router.register(r'orders', OrderViewSet, basename='order')

urlpatterns = [
    # Product routes
    path('products/', product_list_create, name='product-list-create'),
    path('products/<int:pk>/', product_detail, name='product-detail'),

    # Category routes
    path('categories/', category_list_create, name='category-list-create'),
    path('categories/<int:pk>/', category_detail, name='category-detail'),

    # Order routes
    path('orders/', order_list_create, name='order-list-create'),
    path('orders/<int:pk>/', order_detail, name='order-detail'),
    path('orders/<int:pk>/pay/',pay_order, name='order-pay'),

    path('cart/', cart_detail, name='cart-detail'),
    path('cart/add/', cart_add_item, name='cart-add'),
    path('cart/update/', cart_update_item, name='cart-update'),
    path('cart/clear/', cart_clear, name='cart-clear'),

    path('checkout/',checkout_from_cart, name='checkout'),

    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # add import: from shop.views_auth import register_user
    path("register/", register_user, name="register_user"),

]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
