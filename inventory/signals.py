# inventory/signals.py
from decimal import Decimal

from django.db import models
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from .models import PurchaseItem, SaleItem, Product, StockAdjustment


def _recalc_product_stock_and_cost(product_id: int):
    product = Product.objects.get(id=product_id)

    # 1) Stock on hand = purchases - sales + adjustments
    purchased = PurchaseItem.objects.filter(product_id=product_id).aggregate(q=models.Sum('quantity'))['q'] or 0
    sold = SaleItem.objects.filter(product_id=product_id).aggregate(q=models.Sum('quantity'))['q'] or 0
    adjusted = StockAdjustment.objects.filter(product_id=product_id).aggregate(q=models.Sum('delta'))['q'] or 0
    product.stock_on_hand = int(purchased) - int(sold) + int(adjusted)

    # 2) Cost price = latest purchase unit_cost (fallback 0)
    #    (Pick the newest PurchaseItem by purchase date, then id)
    last = (
        PurchaseItem.objects
        .filter(product_id=product_id)
        .select_related('purchase')
        .order_by('-purchase__date', '-id')
        .first()
    )
    product.cost_price = last.unit_cost if last else Decimal('0')

    product.save(update_fields=['stock_on_hand', 'cost_price'])


@receiver(post_save, sender=PurchaseItem)
def purchaseitem_saved(sender, instance, created, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)


@receiver(post_delete, sender=PurchaseItem)
def purchaseitem_deleted(sender, instance, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)


@receiver(post_save, sender=SaleItem)
def saleitem_saved(sender, instance, created, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)


@receiver(post_delete, sender=SaleItem)
def saleitem_deleted(sender, instance, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)


@receiver(post_save, sender=StockAdjustment)
def stockadjustment_saved(sender, instance, created, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)


@receiver(post_delete, sender=StockAdjustment)
def stockadjustment_deleted(sender, instance, **kwargs):
    _recalc_product_stock_and_cost(instance.product_id)
