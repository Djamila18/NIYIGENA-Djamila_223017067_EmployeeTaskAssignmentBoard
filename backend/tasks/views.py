Add employee management API
from django.utils import timezone
from django.shortcuts import render, get_object_or_404, redirect

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Task, Comment, Employee
from .serializers import (
    TaskSerializer,
    CommentSerializer,
    EmployeeSerializer,
)
from .forms import TaskForm, EmployeeForm
from .permissions import get_user_role


# =====================================================
# DASHBOARD
# =====================================================

def home(request):
    all_tasks = Task.objects.all().order_by('-id')

    search_query = request.GET.get('search', '').strip()

    if search_query:
        all_tasks = all_tasks.filter(title__icontains=search_query)

    selected_status = request.GET.get('status', '')

    if selected_status in ['pending', 'in_progress', 'completed']:
        all_tasks = all_tasks.filter(status=selected_status)

    total_tasks = Task.objects.count()
    pending_tasks = Task.objects.filter(status='pending').count()
    in_progress_tasks = Task.objects.filter(status='in_progress').count()
    completed_tasks = Task.objects.filter(status='completed').count()

    today = timezone.localdate()

    overdue_tasks = Task.objects.filter(
        due_date__lt=today
    ).exclude(status='completed').count()

    progress_percentage = (
        round((completed_tasks / total_tasks) * 100)
        if total_tasks > 0 else 0
    )

    context = {
        'tasks': all_tasks,
        'total_tasks': total_tasks,
        'pending_tasks': pending_tasks,
        'in_progress_tasks': in_progress_tasks,
        'completed_tasks': completed_tasks,
        'overdue_tasks': overdue_tasks,
        'progress_percentage': progress_percentage,
        'search_query': search_query,
        'selected_status': selected_status,
    }

    return render(request, 'tasks/home.html', context)


# =====================================================
# HTML TASK FUNCTIONS
# =====================================================

def add_task(request):
    if request.method == 'POST':
        form = TaskForm(request.POST)

        if form.is_valid():
            form.save()
            return redirect('home')
    else:
        form = TaskForm()

    return render(request, 'tasks/add_task.html', {'form': form})


def edit_task(request, pk):
    task = get_object_or_404(Task, pk=pk)

    if request.method == 'POST':
        form = TaskForm(request.POST, instance=task)

        if form.is_valid():
            form.save()
            return redirect('home')
    else:
        form = TaskForm(instance=task)

    return render(request, 'tasks/edit_task.html', {
        'form': form,
        'task': task,
    })


def delete_task(request, pk):
    task = get_object_or_404(Task, pk=pk)

    if request.method == 'POST':
        task.delete()
        return redirect('home')

    return render(request, 'tasks/delete_task.html', {'task': task})


# =====================================================
# SUPABASE USER HELPER FUNCTIONS
# =====================================================

def get_linked_employee(request):
    claims = request.auth

    if not isinstance(claims, dict):
        return None

    supabase_user_id = claims.get('sub')

    if not supabase_user_id:
        return None

    return Employee.objects.filter(
        supabase_user_id=supabase_user_id
    ).first()


def get_accessible_tasks(request):
    role = get_user_role(request)

    if role == 'manager':
        return Task.objects.all()

    employee = get_linked_employee(request)

    if role == 'employee' and employee:
        return Task.objects.filter(assigned_employee=employee)

    return Task.objects.none()


# =====================================================
# TASK LIST API
# =====================================================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def task_list(request):

    role = get_user_role(request)

    if role not in ['manager', 'employee']:
        return Response(
            {'error': 'Your account does not have a valid role.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == 'GET':

        if role == 'employee' and not get_linked_employee(request):
            return Response(
                {'error': 'Your account is not linked to an employee record.'},
                status=status.HTTP_403_FORBIDDEN
            )

        tasks = get_accessible_tasks(request).order_by('-id')
        serializer = TaskSerializer(tasks, many=True)

        return Response(serializer.data)

    if role != 'manager':
        return Response(
            {'error': 'Only managers can create tasks.'},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = TaskSerializer(data=request.data)

    if serializer.is_valid():
        assigned_employee = serializer.validated_data.get(
            'assigned_employee'
        )

        task = serializer.save(
            assignee_id=(
                assigned_employee.pk if assigned_employee else None
            )
        )

        return Response(
            TaskSerializer(task).data,
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# =====================================================
# TASK DETAIL API
# =====================================================

@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def task_detail(request, pk):

    role = get_user_role(request)

    if role not in ['manager', 'employee']:
        return Response(
            {'error': 'Your account does not have a valid role.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if role == 'employee' and not get_linked_employee(request):
        return Response(
            {'error': 'Your account is not linked to an employee record.'},
            status=status.HTTP_403_FORBIDDEN
        )

    task = get_object_or_404(
        get_accessible_tasks(request),
        pk=pk
    )

    if request.method == 'GET':
        return Response(TaskSerializer(task).data)

    if request.method == 'DELETE':

        if role != 'manager':
            return Response(
                {'error': 'Only managers can delete tasks.'},
                status=status.HTTP_403_FORBIDDEN
            )

        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    if role == 'employee':
        if set(request.data.keys()) != {'status'}:
            return Response(
                {'error': 'Employees can only update task status.'},
                status=status.HTTP_403_FORBIDDEN
            )

    serializer = TaskSerializer(
        task,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():

        if (
            role == 'manager'
            and 'assigned_employee' in serializer.validated_data
        ):
            assigned_employee = serializer.validated_data[
                'assigned_employee'
            ]

            task = serializer.save(
                assignee_id=(
                    assigned_employee.pk if assigned_employee else None
                )
            )
        else:
            task = serializer.save()

        return Response(TaskSerializer(task).data)

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# =====================================================
# COMMENT API
# =====================================================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def comment_list(request):

    role = get_user_role(request)

    if role not in ['manager', 'employee']:
        return Response(
            {'error': 'Your account does not have a valid role.'},
            status=status.HTTP_403_FORBIDDEN
        )

    employee = get_linked_employee(request)

    if not employee:
        return Response(
            {'error': 'Your account is not linked to an employee record.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == 'GET':
        comments = Comment.objects.filter(
            task__in=get_accessible_tasks(request)
        ).order_by('-id')

        return Response(
            CommentSerializer(comments, many=True).data
        )

    serializer = CommentSerializer(data=request.data)

    if serializer.is_valid():
        task = serializer.validated_data['task']

        if not get_accessible_tasks(request).filter(pk=task.pk).exists():
            return Response(
                {'error': 'You cannot comment on this task.'},
                status=status.HTTP_403_FORBIDDEN
            )

        comment = serializer.save(author_id=employee.pk)

        return Response(
            CommentSerializer(comment).data,
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# =====================================================
# EXISTING HTML EMPLOYEE MANAGEMENT
# =====================================================

def add_employee(request):
    if request.method == 'POST':
        form = EmployeeForm(request.POST)

        if form.is_valid():
            form.save()
            return redirect('employee-list')
    else:
        form = EmployeeForm()

    return render(request, 'tasks/add_employee.html', {'form': form})


def edit_employee(request, pk):
    employee = get_object_or_404(Employee, pk=pk)

    if request.method == 'POST':
        form = EmployeeForm(request.POST, instance=employee)

        if form.is_valid():
            form.save()
            return redirect('employee-list')
    else:
        form = EmployeeForm(instance=employee)

    return render(request, 'tasks/edit_employee.html', {
        'form': form,
        'employee': employee,
    })


def delete_employee(request, pk):
    employee = get_object_or_404(Employee, pk=pk)

    if request.method == 'POST':
        employee.delete()
        return redirect('employee-list')

    return render(request, 'tasks/delete_employee.html', {
        'employee': employee,
    })


def employee_list(request):
    employees = Employee.objects.all().order_by('-id')

    return render(request, 'tasks/employee_list.html', {
        'employees': employees,
    })


# =====================================================
# EMPLOYEE MANAGEMENT API
# MANAGERS ONLY
# =====================================================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def employee_api_list(request):

    if get_user_role(request) != 'manager':
        return Response(
            {'error': 'Only managers can manage employees.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == 'GET':
        employees = Employee.objects.all().order_by('-id')

        serializer = EmployeeSerializer(
            employees,
            many=True
        )

        return Response(serializer.data)

    serializer = EmployeeSerializer(data=request.data)

    if serializer.is_valid():
        employee = serializer.save()

        return Response(
            EmployeeSerializer(employee).data,
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def employee_api_detail(request, pk):

    if get_user_role(request) != 'manager':
        return Response(
            {'error': 'Only managers can manage employees.'},
            status=status.HTTP_403_FORBIDDEN
        )

    employee = get_object_or_404(Employee, pk=pk)

    if request.method == 'GET':
        return Response(EmployeeSerializer(employee).data)

    if request.method == 'PATCH':
        serializer = EmployeeSerializer(
            employee,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            employee = serializer.save()

            return Response(EmployeeSerializer(employee).data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    employee.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)
