import uuid
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("inquiries", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="inquiry",
            name="public_token",
            field=models.UUIDField(default=uuid.uuid4, unique=True, editable=False),
        ),
        migrations.AddField(
            model_name="inquiry",
            name="reference",
            field=models.CharField(max_length=20, unique=True, editable=False, default=""),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="inquiryitem",
            name="slug",
            field=models.CharField(max_length=140, blank=True, default=""),
            preserve_default=False,
        ),
    ]
