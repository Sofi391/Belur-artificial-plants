from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="PendingImageUpload",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("object_key", models.CharField(max_length=512, unique=True)),
                ("product_type", models.CharField(max_length=10)),
                ("product_id", models.PositiveIntegerField()),
                ("sort_order", models.PositiveSmallIntegerField()),
                ("content_type", models.CharField(max_length=20)),
                ("is_confirmed", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("expires_at", models.DateTimeField()),
            ],
            options={"indexes": [models.Index(fields=["object_key", "is_confirmed"], name="dashboard_p_object__idx")]},
        ),
    ]
