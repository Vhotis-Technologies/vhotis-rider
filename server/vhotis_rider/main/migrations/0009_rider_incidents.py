"""
Add RiderIncident, RiderPerformanceSnapshot, and RiderIncidentEvidence models.
"""
import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('main', '0008_alter_orderitem_pickup_location'),
    ]

    operations = [

        # ------------------------------------------------------------------
        # 1. RiderIncident
        # ------------------------------------------------------------------
        migrations.CreateModel(
            name='RiderIncident',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('incident_number', models.CharField(
                    blank=True,
                    db_index=True,
                    help_text='Auto-generated: RID-YYYYMMDD-NNNNN',
                    max_length=24,
                    unique=True,
                )),
                ('incident_type', models.CharField(
                    choices=[
                        ('store_closed', 'Store Closed at Pickup'),
                        ('item_unavailable', 'Item Unavailable at Store'),
                        ('wrong_address', 'Wrong or Inaccessible Address'),
                        ('customer_unavailable', 'Customer Unavailable at Delivery'),
                        ('customer_behavior', 'Customer Behaviour Issue'),
                        ('vehicle_issue', 'Vehicle / Equipment Issue'),
                        ('safety_concern', 'Safety Concern'),
                        ('delivery_blocked', 'Delivery Blocked or Refused'),
                        ('payment_issue', 'Payment / Earnings Issue'),
                        ('app_issue', 'App or Technical Issue'),
                        ('other', 'Other'),
                    ],
                    db_index=True,
                    max_length=30,
                )),
                ('subject', models.CharField(max_length=255)),
                ('description', models.TextField(blank=True, default='')),
                ('store_id', models.CharField(blank=True, db_index=True, default='', max_length=100)),
                ('order_item_ids', models.JSONField(
                    blank=True,
                    default=list,
                    help_text='Item IDs from main app affected by this incident.',
                )),
                ('latitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('longitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('priority', models.CharField(
                    choices=[
                        ('low', 'Low'),
                        ('normal', 'Normal'),
                        ('high', 'High'),
                        ('urgent', 'Urgent'),
                    ],
                    db_index=True,
                    default='normal',
                    max_length=10,
                )),
                ('status', models.CharField(
                    choices=[
                        ('open', 'Open'),
                        ('under_review', 'Under Review'),
                        ('resolved', 'Resolved'),
                        ('closed', 'Closed'),
                    ],
                    db_index=True,
                    default='open',
                    max_length=20,
                )),
                ('resolution_notes', models.TextField(blank=True, default='')),
                ('action_taken', models.CharField(
                    blank=True,
                    default='',
                    help_text='warning | cleared | suspension | no_action',
                    max_length=50,
                )),
                ('main_app_order_id', models.CharField(blank=True, db_index=True, default='', max_length=100)),
                ('support_case_id', models.CharField(
                    blank=True,
                    default='',
                    help_text='Reference once synced to the support management system.',
                    max_length=50,
                )),
                ('source_action', models.CharField(
                    choices=[
                        ('report_store_closed', 'Auto: Store Closed Report'),
                        ('report_item_unavailable', 'Auto: Item Unavailable Report'),
                        ('manual', 'Manually Filed by Rider'),
                    ],
                    default='manual',
                    help_text='How this incident was created.',
                    max_length=30,
                )),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('resolved_at', models.DateTimeField(blank=True, null=True)),
                # FKs
                ('order', models.ForeignKey(
                    blank=True,
                    null=True,
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='incidents',
                    to='main.order',
                )),
                ('pickup_location', models.ForeignKey(
                    blank=True,
                    null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='incidents',
                    to='main.pickuplocation',
                )),
                ('rider', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='incidents',
                    to='main.rider',
                )),
            ],
            options={
                'verbose_name': 'Rider Incident',
                'verbose_name_plural': 'Rider Incidents',
                'db_table': 'rider_incidents',
                'ordering': ['-created_at'],
            },
        ),

        migrations.AddIndex(
            model_name='riderincident',
            index=models.Index(fields=['rider', 'status'], name='rider_incident_rider_status_idx'),
        ),
        migrations.AddIndex(
            model_name='riderincident',
            index=models.Index(fields=['rider', '-created_at'], name='rider_incident_rider_date_idx'),
        ),
        migrations.AddIndex(
            model_name='riderincident',
            index=models.Index(fields=['main_app_order_id'], name='rider_incident_main_order_idx'),
        ),
        migrations.AddIndex(
            model_name='riderincident',
            index=models.Index(fields=['incident_type', 'status'], name='rider_incident_type_status_idx'),
        ),

        # ------------------------------------------------------------------
        # 2. RiderPerformanceSnapshot
        # ------------------------------------------------------------------
        migrations.CreateModel(
            name='RiderPerformanceSnapshot',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('rating', models.DecimalField(decimal_places=2, default=0, max_digits=3)),
                ('total_ratings', models.IntegerField(default=0)),
                ('total_deliveries', models.IntegerField(default=0)),
                ('successful_deliveries', models.IntegerField(default=0)),
                ('completion_rate', models.DecimalField(decimal_places=2, default=100, max_digits=5)),
                ('on_time_rate', models.DecimalField(decimal_places=2, default=100, max_digits=5)),
                ('employment_status', models.CharField(default='active', max_length=20)),
                ('is_approved', models.BooleanField(default=False)),
                ('open_incidents_count', models.IntegerField(default=0)),
                ('incidents_last_30_days', models.IntegerField(default=0)),
                ('captured_at', models.DateTimeField(auto_now_add=True)),
                ('incident', models.OneToOneField(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='performance_snapshot',
                    to='main.riderincident',
                )),
                ('rider', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='performance_snapshots',
                    to='main.rider',
                )),
            ],
            options={
                'verbose_name': 'Rider Performance Snapshot',
                'verbose_name_plural': 'Rider Performance Snapshots',
                'db_table': 'rider_performance_snapshots',
            },
        ),

        # ------------------------------------------------------------------
        # 3. RiderIncidentEvidence
        # ------------------------------------------------------------------
        migrations.CreateModel(
            name='RiderIncidentEvidence',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('evidence_type', models.CharField(
                    choices=[
                        ('photo', 'Photo'),
                        ('video', 'Video'),
                        ('screenshot', 'App Screenshot'),
                        ('statement', 'Written Statement'),
                        ('other', 'Other'),
                    ],
                    default='photo',
                    max_length=20,
                )),
                ('file_url', models.URLField(blank=True, default='', max_length=500)),
                ('text_content', models.TextField(blank=True, default='')),
                ('latitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('longitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('captured_at', models.DateTimeField(auto_now_add=True)),
                ('incident', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='evidence',
                    to='main.riderincident',
                )),
            ],
            options={
                'verbose_name': 'Rider Incident Evidence',
                'verbose_name_plural': 'Rider Incident Evidence',
                'db_table': 'rider_incident_evidence',
                'ordering': ['captured_at'],
            },
        ),
    ]
