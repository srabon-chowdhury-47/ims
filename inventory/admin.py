from django.contrib import admin
from .models import (
    Category, Product, Supplier,
    Purchase, PurchaseItem,
    Sale, SaleItem,
    StockAdjustment
)


class PurchaseItemInline(admin.TabularInline):
    model = PurchaseItem
    extra = 0


@admin.register(Purchase)
class PurchaseAdmin(admin.ModelAdmin):
    inlines = [PurchaseItemInline]
    list_display = ('id', 'supplier', 'date', 'total_amount')


class SaleItemInline(admin.TabularInline):
    model = SaleItem
    extra = 0


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    inlines = [SaleItemInline]
    list_display = ('id', 'customer_name', 'date', 'total_amount')


admin.site.register(Category)
admin.site.register(Product)
admin.site.register(Supplier)
admin.site.register(StockAdjustment)
