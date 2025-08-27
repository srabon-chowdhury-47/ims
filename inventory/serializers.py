from rest_framework import serializers
from .models import (
    Category, Product, Supplier,
    Purchase, PurchaseItem,
    Sale, SaleItem,
    StockAdjustment
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'sku', 'category', 'category_name', 'unit',
            'cost_price', 'sale_price', 'stock_on_hand', 'is_active',
            'created_at', 'updated_at'
        ]


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = '__all__'


class PurchaseItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = PurchaseItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_cost', 'subtotal']
        read_only_fields = ['subtotal']


class PurchaseSerializer(serializers.ModelSerializer):
    items = PurchaseItemSerializer(many=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Purchase
        fields = ['id', 'supplier', 'invoice_no', 'date', 'notes', 'items', 'total', 'created_at', 'updated_at']

    def get_total(self, obj):
        return obj.total_amount()

    def create(self, validated_data):
        items = validated_data.pop('items', [])
        purchase = Purchase.objects.create(**validated_data)
        for it in items:
            PurchaseItem.objects.create(purchase=purchase, **it)
        return purchase


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = SaleItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'subtotal']
        read_only_fields = ['subtotal']


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Sale
        fields = ['id', 'customer_name', 'invoice_no', 'date', 'notes', 'items', 'total', 'created_at', 'updated_at']

    def get_total(self, obj):
        return obj.total_amount()

    def create(self, validated_data):
        items = validated_data.pop('items', [])
        sale = Sale.objects.create(**validated_data)
        for it in items:
            SaleItem.objects.create(sale=sale, **it)
        return sale


class StockAdjustmentSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = StockAdjustment
        fields = ['id', 'product', 'product_name', 'delta', 'reason', 'created_at', 'updated_at']
