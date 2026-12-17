# Adds category field to Task for organizing Exam / CAT / Other tasks

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('tasks', '0005_employee_supabase_user_id'),
    ]

    operations = [
        migrations.AddField(
            model_name='task',
            name='category',
            field=models.CharField(
                choices=[('exam', 'Exam'), ('cat', 'CAT'), ('other', 'Other')],
                default='other',
                max_length=20,
            ),
        ),
    ]
