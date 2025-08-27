# inventory/views.py
from decimal import Decimal
from django.db.models import Sum, F, ExpressionWrapper, DecimalField
from django.db.models.deletion import ProtectedError

from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import (
    Category, Product, Supplier,
    Purchase, PurchaseItem,
    Sale, SaleItem,
    StockAdjustment,
)
from .serializers import (
    CategorySerializer, ProductSerializer, SupplierSerializer,
    PurchaseSerializer, SaleSerializer, StockAdjustmentSerializer,
)


class IsAdminOnly(permissions.IsAdminUser):
    """Single-role app — only admin can use the API."""
    pass


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOnly]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by('-id')
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOnly]

    def destroy(self, request, *args, **kwargs):
        """
        Try to hard-delete. If blocked by FK protection (history exists),
        archive instead (soft delete) by setting is_active=False.
        """
        instance = self.get_object()
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            instance.is_active = False
            instance.save(update_fields=["is_active"])
            return Response(
                {"detail": "Product has history, so it was archived (is_active=false) instead of deleted."},
                status=status.HTTP_200_OK
            )


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all().order_by('name')
    serializer_class = SupplierSerializer
    permission_classes = [IsAdminOnly]


class PurchaseViewSet(viewsets.ModelViewSet):
    queryset = Purchase.objects.prefetch_related('items').order_by('-id')
    serializer_class = PurchaseSerializer
    permission_classes = [IsAdminOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.prefetch_related('items').order_by('-id')
    serializer_class = SaleSerializer
    permission_classes = [IsAdminOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class StockAdjustmentViewSet(viewsets.ModelViewSet):
    queryset = StockAdjustment.objects.select_related('product').order_by('-id')
    serializer_class = StockAdjustmentSerializer
    permission_classes = [IsAdminOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


@api_view(['GET'])
@permission_classes([IsAdminOnly])
def dashboard_stats(request):
    """
    KPIs returned:
      - products: count
      - total_stock_qty: sum of stock_on_hand
      - purchases, sales: counts
      - total_purchase_spend (Investments): Σ(qty * unit_cost)
      - total_sales_revenue: Σ(qty * unit_price)
      - cogs (moving-average per product)
      - profit = revenue - cogs
      - gross_margin_pct
      - inventory_value_cost = Σ(on_hand * avg_cost_per_product)
    """
    # Basic counts
    products_count = Product.objects.count()
    total_stock_qty = Product.objects.aggregate(v=Sum('stock_on_hand'))['v'] or 0
    purchases_count = Purchase.objects.count()
    sales_count = Sale.objects.count()

    money_field = DecimalField(max_digits=20, decimal_places=4)

    # Aggregates per product
    purch_by_product = (
        PurchaseItem.objects
        .values('product')
        .annotate(
            qty=Sum('quantity'),
            value=Sum(ExpressionWrapper(F('quantity') * F('unit_cost'), output_field=money_field)),
        )
    )
    sales_by_product = (
        SaleItem.objects
        .values('product')
        .annotate(
            qty=Sum('quantity'),
            revenue=Sum(ExpressionWrapper(F('quantity') * F('unit_price'), output_field=money_field)),
        )
    )
    stock_rows = Product.objects.values('id', 'stock_on_hand')

    purch_map = {r['product']: r for r in purch_by_product}
    sales_map = {r['product']: r for r in sales_by_product}
    stock_map = {r['id']: r['stock_on_hand'] for r in stock_rows}

    # Totals (all-time)
    total_purchase_spend = sum(Decimal(r['value'] or 0) for r in purch_by_product) or Decimal('0')
    total_sales_revenue = sum(Decimal(r['revenue'] or 0) for r in sales_by_product) or Decimal('0')

    # Compute COGS (moving-average) and inventory value at cost
    cogs = Decimal('0')
    inventory_value_cost = Decimal('0')

    product_ids = set(purch_map.keys()) | set(sales_map.keys()) | set(stock_map.keys())

    for pid in product_ids:
      p_qty = Decimal(purch_map.get(pid, {}).get('qty') or 0)
      p_val = Decimal(purch_map.get(pid, {}).get('value') or 0)
      s_qty = Decimal(sales_map.get(pid, {}).get('qty') or 0)
      on_hand = Decimal(stock_map.get(pid, 0))

      avg_cost = (p_val / p_qty) if p_qty else Decimal('0')

      cogs += (avg_cost * s_qty)
      inventory_value_cost += (avg_cost * on_hand)

    profit = total_sales_revenue - cogs
    gross_margin_pct = (profit / total_sales_revenue * Decimal('100')) if total_sales_revenue else None

    return Response({
        "products": products_count,
        "total_stock_qty": total_stock_qty,
        "purchases": purchases_count,
        "sales": sales_count,

        "total_purchase_spend": round(total_purchase_spend, 2),  # Investments
        "total_sales_revenue": round(total_sales_revenue, 2),
        "cogs": round(cogs, 2),
        "profit": round(profit, 2),
        "gross_margin_pct": float(round(gross_margin_pct, 2)) if gross_margin_pct is not None else None,
        "inventory_value_cost": round(inventory_value_cost, 2),
    })
