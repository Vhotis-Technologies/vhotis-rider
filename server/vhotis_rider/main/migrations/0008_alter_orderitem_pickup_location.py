import django.db.models.deletion
from django.db import migrations, models


def cleanup_delivered_order_locations(apps, schema_editor):
    Order = apps.get_model('main', 'Order')
    OrderItem = apps.get_model('main', 'OrderItem')
    PickupLocation = apps.get_model('main', 'PickupLocation')
    DeliveryLocation = apps.get_model('main', 'DeliveryLocation')

    delivered_order_ids = list(
        Order.objects.filter(status='delivered').values_list('pk', flat=True)
    )
    if not delivered_order_ids:
        return

    OrderItem.objects.filter(order_id__in=delivered_order_ids).update(pickup_location=None)
    PickupLocation.objects.filter(order_id__in=delivered_order_ids).delete()
    DeliveryLocation.objects.filter(order_id__in=delivered_order_ids).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('main', '0007_delete_orderstatushistory'),
    ]

    operations = [
        migrations.AlterField(
            model_name='orderitem',
            name='pickup_location',
            field=models.ForeignKey(
                blank=True,
                help_text='Which pickup location this item is from',
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='items',
                to='main.pickuplocation',
            ),
        ),
        migrations.RunPython(
            cleanup_delivered_order_locations,
            migrations.RunPython.noop,
        ),
    ]
