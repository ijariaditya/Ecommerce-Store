from rest_framework import serializers
from .models import Category, Product, Order, OrderItem,Cart,CartItem

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id','name','slug','description']

class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(write_only=True, source='category', queryset=Category.objects.all(), required=False)

    class Meta:
        model = Product
        fields = ['id','name','slug','description','price','inventory','image','category','category_id','active']

class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(write_only=True, source='product', queryset=Product.objects.all())

    class Meta:
        model = OrderItem
        fields = ['id','product','product_id','price','quantity']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    class Meta:
        model = Order
        fields = ['id','user','full_name','email','address','created_at','status','total','items']
        read_only_fields = ['user','created_at','status','total']

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        request = self.context.get('request')
        user = request.user if request and request.user.is_authenticated else None

        order = Order.objects.create(user=user, **validated_data)
        total = 0
        for item in items_data:
            product = item['product']
            price = product.price
            qty = item.get('quantity',1)
            OrderItem.objects.create(order=order, product=product, price=price, quantity=qty)
            total += price * qty
            # decrement inventory (basic)
            if product.inventory is not None:
                product.inventory = max(product.inventory - qty, 0)
                product.save()
        order.total = total
        order.save()
        return order


# ----------------
# Order Create: simpler serializer for checkout (accept product_id + qty)
# ----------------
class OrderCreateItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField()

class OrderCreateSerializer(serializers.Serializer):
    full_name = serializers.CharField()
    email = serializers.EmailField()
    address = serializers.CharField()
    items = OrderCreateItemSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("Order must have at least one item.")
        return value

    def create(self, validated_data):
        # similar logic to OrderSerializer.create but accepts product_id
        user = self.context.get("request").user if self.context.get("request") and self.context.get("request").user.is_authenticated else None
        items = validated_data.pop("items")
        order = Order.objects.create(user=user, **validated_data)
        total = 0
        for it in items:
            prod = Product.objects.get(pk=it["product_id"])
            price = prod.price
            qty = it["quantity"]
            OrderItem.objects.create(order=order, product=prod, price=price, quantity=qty)
            total += price * qty
            # decrement inventory (simple approach)
            if prod.inventory is not None:
                prod.inventory = max(0, prod.inventory - qty)
                prod.save()
        order.total = total
        order.save()
        return order


# ----------------
# Cart serializers
# ----------------
class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(write_only=True, queryset=Product.objects.filter(active=True), source="product")
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ("id","product","product_id","quantity","line_total")

    def get_line_total(self, obj):
        return obj.line_total()

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    class Meta:
        model = Cart
        fields = ("id","user","session_key","items","created_at","updated_at")