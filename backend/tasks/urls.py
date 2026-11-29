
from django.urls import path
from . import views

urlpatterns = [
    # Task management pages
    path('add-task/', views.add_task, name='add-task'),
    path('edit-task/<int:pk>/', views.edit_task, name='edit-task'),
    path('delete-task/<int:pk>/', views.delete_task, name='delete-task'),

    # Employee management pages
    path('employees/', views.employee_list, name='employee-list'),
    path('add-employee/', views.add_employee, name='add-employee'),
    path('edit-employee/<int:pk>/', views.edit_employee, name='edit-employee'),
    path('delete-employee/<int:pk>/', views.delete_employee, name='delete-employee'), 

    # Task API
    path('tasks/', views.task_list, name='task-list'),
    path('tasks/<int:pk>/', views.task_detail, name='task-detail'),

    # Comments API
    path('comments/', views.comment_list, name='comment-list'),
]




