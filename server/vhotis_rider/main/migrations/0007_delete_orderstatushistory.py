from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('main', '0006_alter_order_options_and_more'),
    ]

    operations = [
        migrations.DeleteModel(
            name='OrderStatusHistory',
        ),
    ]
