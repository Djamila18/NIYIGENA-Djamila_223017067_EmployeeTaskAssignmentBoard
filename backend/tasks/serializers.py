
from rest_framework import serializers
from .models import Task, Comment, Employee


class TaskSerializer(serializers.ModelSerializer):
    is_overdue = serializers.ReadOnlyField()

    employee_name = serializers.CharField(
        source='assigned_employee.full_name',
        read_only=True
    )

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'category',
            'assignee_id',
            'assigned_employee',
            'employee_name',
            'status',
            'due_date',
            'created_at',
            'is_overdue',
        ]
        read_only_fields = [
            'id',
            'created_at',
            'is_overdue',
            'employee_name',
        ]


class CommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = [
            'id',
            'task',
            'author_id',
            'body',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'author_id',
            'created_at',
        ]


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = [
            'id',
            'full_name',
            'email',
            'phone_number',
            'department',
            'job_position',
            'supabase_user_id',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
