from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet, ProductViewSet, SupplierViewSet,
    PurchaseViewSet, SaleViewSet, StockAdjustmentViewSet,
    dashboard_stats
)

router = DefaultRouter()
router.register('categories', CategoryViewSet)
router.register('products', ProductViewSet)
router.register('suppliers', SupplierViewSet)
router.register('purchases', PurchaseViewSet)
router.register('sales', SaleViewSet)
router.register('adjustments', StockAdjustmentViewSet)

urlpatterns = [
    path('dashboard/', dashboard_stats, name='dashboard'),
    path('', include(router.urls)),
]
