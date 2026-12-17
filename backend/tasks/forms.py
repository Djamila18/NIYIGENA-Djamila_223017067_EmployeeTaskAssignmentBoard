
from django import forms
from .models import Task, Employee


class TaskForm(forms.ModelForm):

    class Meta:
        model = Task

        fields = [
            'title',
            'category',
            'assigned_employee',
            'status',
            'due_date',
        ]

        widgets = {
            'due_date': forms.DateInput(
                attrs={'type': 'date'}
            ),
        }


class EmployeeForm(forms.ModelForm):
    class Meta:
        model = Employee

        fields = [
            'full_name',
            'email',
            'phone_number',
            'department',
            'job_position',
        ]
