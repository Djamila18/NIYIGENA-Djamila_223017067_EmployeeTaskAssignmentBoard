
"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Task {
  id: number;
  title: string;
  category: "exam" | "cat" | "other";
  employee_name?: string;
  assigned_employee: number | null;
  status: "pending" | "in_progress" | "completed";
  due_date: string;
  is_overdue: boolean;
}

interface Employee {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
  department: string;
  job_position: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

export default function Home() {
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const [employeeError, setEmployeeError] = useState("");
  const [employeeMessage, setEmployeeMessage] = useState("");
  const [addingEmployee, setAddingEmployee] = useState(false);

  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [activeDropColumn, setActiveDropColumn] = useState<string | null>(null);

  const [boardMessage, setBoardMessage] = useState("");
  const [boardError, setBoardError] = useState("");

  const [employeeForm, setEmployeeForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    department: "",
    job_position: "",
  });

  const [categoryFilter, setCategoryFilter] = useState("all");

  // AUTHENTICATION
  const getAuthHeaders = async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(sessionError.message);
    }

    if (!session) {
      router.replace("/login");
      throw new Error("Please log in again.");
    }

    if (!API_URL) {
      throw new Error("Backend API URL is missing.");
    }

    return {
      Authorization: `Bearer ${session.access_token}`,
    };
  };

  // LOGOUT
  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setLogoutError(
        err instanceof Error ? err.message : "Unable to log out."
      );
      setLoggingOut(false);
    }
  };

  // LOAD TASKS AND EMPLOYEES
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const headers = await getAuthHeaders();

        const [taskResponse, employeeResponse] = await Promise.all([
          fetch(`${API_URL}/api/tasks/`, {
            cache: "no-store",
            headers,
          }),
          fetch(`${API_URL}/api/employees/`, {
            cache: "no-store",
            headers,
          }),
        ]);

        if (!taskResponse.ok) {
          throw new Error(
            `Unable to load tasks: ${taskResponse.status}. ${await taskResponse.text()}`
          );
        }

        if (!employeeResponse.ok) {
          throw new Error(
            `Unable to load employees: ${employeeResponse.status}. ${await employeeResponse.text()}`
          );
        }

        const taskData: Task[] = await taskResponse.json();
        const employeeData: Employee[] = await employeeResponse.json();

        if (active) {
          setTasks(taskData);
          setEmployees(employeeData);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  // ADD EMPLOYEE
  const handleAddEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setAddingEmployee(true);
    setEmployeeError("");
    setEmployeeMessage("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/api/employees/`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(employeeForm),
      });

      if (!response.ok) {
        throw new Error(
          `Unable to add employee: ${response.status}. ${await response.text()}`
        );
      }

      const newEmployee: Employee = await response.json();

      setEmployees((current) => [...current, newEmployee]);

      setEmployeeForm({
        full_name: "",
        email: "",
        phone_number: "",
        department: "",
        job_position: "",
      });

      setEmployeeMessage("Employee added successfully.");
    } catch (err) {
      setEmployeeError(
        err instanceof Error ? err.message : "Unable to add employee."
      );
    } finally {
      setAddingEmployee(false);
    }
  };

  // START DRAGGING A TASK
  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    taskId: number
  ) => {
    setDraggedTaskId(taskId);

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(taskId));
  };

  // UPDATE TASK STATUS
  const handleDrop = async (
    taskId: number,
    newStatus: Task["status"]
  ) => {
    const task = tasks.find((item) => item.id === taskId);

    if (!task || task.status === newStatus) {
      setDraggedTaskId(null);
      setActiveDropColumn(null);
      return;
    }

    setUpdatingTaskId(taskId);
    setBoardMessage("");
    setBoardError("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/api/tasks/${taskId}/`, {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error(
          `Django rejected the status update: ${response.status}. ${await response.text()}`
        );
      }

      const responseText = await response.text();
      const updatedTask = responseText
        ? JSON.parse(responseText)
        : {};

      setTasks((current) =>
        current.map((item) =>
          item.id === taskId
            ? { ...item, ...updatedTask, status: newStatus }
            : item
        )
      );

      setBoardMessage("Task status updated successfully.");
    } catch (err) {
      setBoardError(
        err instanceof Error ? err.message : "Unable to update task."
      );
    } finally {
      setUpdatingTaskId(null);
      setDraggedTaskId(null);
      setActiveDropColumn(null);
    }
  };

  // DASHBOARD STATISTICS
  const total = tasks.length;

  const pending = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const inProgress = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const completed = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const overdue = tasks.filter(
    (task) => task.is_overdue
  ).length;

  const progress =
    total > 0 ? Math.round((completed / total) * 100) : 0;

  const filteredTasks =
    categoryFilter === "all"
      ? tasks
      : tasks.filter((task) => task.category === categoryFilter);

  const stats = [
    {
      label: "Total Tasks",
      value: total,
      color: "text-blue-600",
      icon: "▤",
    },
    {
      label: "Pending",
      value: pending,
      color: "text-amber-600",
      icon: "◷",
    },
    {
      label: "In Progress",
      value: inProgress,
      color: "text-violet-600",
      icon: "↻",
    },
    {
      label: "Completed",
      value: completed,
      color: "text-emerald-600",
      icon: "✓",
    },
  ];

  const columns = [
    { status: "pending" as const, label: "Pending" },
    { status: "in_progress" as const, label: "In Progress" },
    { status: "completed" as const, label: "Completed" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white p-6 md:flex">
          <h1 className="text-xl font-bold text-blue-700">
            TaskBoard
          </h1>

          <p className="mt-1 text-xs text-slate-400">
            EMPLOYEE MANAGEMENT
          </p>

          <nav className="mt-10 space-y-2">
            <a
              href="/dashboard"
              className="block rounded-lg bg-blue-50 px-4 py-3 font-semibold text-blue-700"
            >
              Dashboard
            </a>

            <a
              href="#tasks"
              className="block rounded-lg px-4 py-3 text-slate-600 hover:bg-slate-100"
            >
              All Tasks
            </a>

            <a
              href="#employees"
              className="block rounded-lg px-4 py-3 text-slate-600 hover:bg-slate-100"
            >
              Employees
            </a>

            <a
              href="#board"
              className="block rounded-lg px-4 py-3 text-slate-600 hover:bg-slate-100"
            >
              Kanban Board
            </a>
          </nav>

          <div className="mt-auto rounded-xl bg-blue-50 p-4">
            <p className="font-semibold text-blue-800">
              Employee Task Board
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Organize work, assign tasks and track progress.
            </p>
          </div>
        </aside>

        {/* MAIN DASHBOARD */}
        <section className="min-w-0 flex-1 p-5 md:p-8">

          {/* HEADER */}
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">
                Workspace / Overview
              </p>

              <h2 className="mt-1 text-2xl font-bold">
                Dashboard
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Welcome back! Here is your team's task overview.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
                Manager
              </span>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </header>

          {logoutError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {logoutError}
            </div>
          )}

          {/* LOADING AND ERROR */}
          {loading ? (
            <div className="mt-8 rounded-xl border bg-white p-8 text-center">
              Loading tasks and employees from Django...
            </div>
          ) : error ? (
            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
              <h3 className="font-bold">Unable to load dashboard</h3>
              <p className="mt-2 break-words text-sm">{error}</p>
            </div>
          ) : (
            <>
              {/* STATISTICS */}
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-500">
                        {stat.label}
                      </p>

                      <span className={`text-2xl ${stat.color}`}>
                        {stat.icon}
                      </span>
                    </div>

                    <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* PROGRESS AND OVERDUE */}
              <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">Task Progress</h3>

                    <span className="text-sm font-semibold text-blue-700">
                      {progress}% completed
                    </span>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="mt-3 text-sm text-slate-500">
                    {completed} out of {total} tasks have been completed.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h3 className="font-bold">Overdue Tasks</h3>

                  <p className="mt-3 text-3xl font-bold text-red-600">
                    {overdue}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Tasks past their due date.
                  </p>
                </div>
              </div>

              {/* ALL TASKS */}
              <section
                id="tasks"
                className="mt-8 rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
                  <div>
                    <h3 className="text-lg font-bold">All Tasks</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Tasks retrieved directly from your Django database.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-sm font-semibold text-slate-700">
                      Category
                    </label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-sm"
                    >
                      <option value="all">All</option>
                      <option value="exam">Exam</option>
                      <option value="cat">CAT</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                {tasks.length === 0 ? (
                  <p className="mt-6 rounded-lg bg-slate-50 p-5 text-center text-slate-500">
                    No tasks found.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Task</th>
                          <th className="p-3">Assignee</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Deadline</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredTasks.map((task) => (
                          <tr
                            key={task.id}
                            className="border-b border-slate-100 hover:bg-slate-50"
                          >
                            <td className="p-3">{task.id}</td>

                            <td className="p-3 font-semibold">
                              {task.title}
                            </td>

                            <td className="p-3">
                              {task.employee_name || "Unassigned"}
                            </td>

                            <td className="p-3 text-slate-500">
                              {task.due_date}
                            </td>

                            <td className="p-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  task.status === "completed"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : task.status === "in_progress"
                                    ? "bg-violet-100 text-violet-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {task.status.replace("_", " ")}
                              </span>
                            </td>

                            <td className="p-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  task.category === "exam"
                                    ? "bg-blue-100 text-blue-700"
                                    : task.category === "cat"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {task.category === "exam"
                                  ? "Exam"
                                  : task.category === "cat"
                                    ? "CAT"
                                    : "Other"}
                              </span>
                            </td>

                            <td className="p-3">
                              {task.is_overdue ? (
                                <span className="font-semibold text-red-600">
                                  Overdue
                                </span>
                              ) : (
                                <span className="text-emerald-600">
                                  On time
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* EMPLOYEE MANAGEMENT */}
              <section
                id="employees"
                className="mt-8 rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-bold">Employee Management</h3>

                <p className="mt-1 text-sm text-slate-500">
                  Register and view your team members.
                </p>

                <form onSubmit={handleAddEmployee} className="mt-5">
                  <h4 className="mb-4 font-semibold">Add Employee</h4>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name"
                      value={employeeForm.full_name}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          full_name: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-300 p-3"
                    />

                    <input
                      required
                      type="email"
                      placeholder="Email"
                      value={employeeForm.email}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          email: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-300 p-3"
                    />

                    <input
                      required
                      placeholder="Phone Number"
                      value={employeeForm.phone_number}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          phone_number: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-300 p-3"
                    />

                    <input
                      required
                      placeholder="Department"
                      value={employeeForm.department}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          department: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-300 p-3"
                    />

                    <input
                      required
                      placeholder="Job Position"
                      value={employeeForm.job_position}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          job_position: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-300 p-3 md:col-span-2"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={addingEmployee}
                    className="mt-4 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {addingEmployee ? "Adding Employee..." : "Add Employee"}
                  </button>

                  {employeeMessage && (
                    <p className="mt-3 text-sm text-emerald-700">
                      {employeeMessage}
                    </p>
                  )}

                  {employeeError && (
                    <p className="mt-3 break-words text-sm text-red-600">
                      {employeeError}
                    </p>
                  )}
                </form>

                <div className="mt-8">
                  <h4 className="font-bold">
                    Registered Employees ({employees.length})
                  </h4>

                  {employees.length === 0 ? (
                    <p className="mt-4 rounded-lg bg-slate-50 p-5 text-center text-slate-500">
                      No employees registered yet.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="p-3">ID</th>
                            <th className="p-3">Full Name</th>
                            <th className="p-3">Email</th>
                            <th className="p-3">Department</th>
                            <th className="p-3">Position</th>
                          </tr>
                        </thead>

                        <tbody>
                          {employees.map((employee) => (
                            <tr
                              key={employee.id}
                              className="border-b border-slate-100"
                            >
                              <td className="p-3">{employee.id}</td>
                              <td className="p-3 font-semibold">
                                {employee.full_name}
                              </td>
                              <td className="p-3">{employee.email}</td>
                              <td className="p-3">{employee.department}</td>
                              <td className="p-3">{employee.job_position}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>

              {/* KANBAN BOARD */}
              <section
                id="board"
                className="mt-8 rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-bold">Kanban Board</h3>

                <p className="mt-1 text-sm text-slate-500">
                  Drag tasks between columns to request a status update.
                </p>

                {boardMessage && (
                  <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                    {boardMessage}
                  </p>
                )}

                {boardError && (
                  <p className="mt-3 break-words rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {boardError}
                  </p>
                )}

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {columns.map((column) => (
                    <div
                      key={column.status}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        setActiveDropColumn(column.status);
                      }}
                      onDragLeave={() => {
                        setActiveDropColumn((current) =>
                          current === column.status ? null : current
                        );
                      }}
                      onDrop={(event) => {
                        event.preventDefault();

                        const storedId =
                          event.dataTransfer.getData("text/plain");

                        const taskId = Number(
                          storedId || draggedTaskId
                        );

                        setActiveDropColumn(null);

                        if (Number.isInteger(taskId) && taskId > 0) {
                          void handleDrop(taskId, column.status);
                        } else {
                          setDraggedTaskId(null);
                        }
                      }}
                      className={`min-h-64 rounded-xl border-2 border-dashed p-4 transition-colors ${
                        activeDropColumn === column.status
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-300 bg-slate-100"
                      }`}
                    >
                      <h4 className="mb-4 font-bold">
                        {column.label} (
                        {tasks.filter(
                          (task) => task.status === column.status
                        ).length}
                        )
                      </h4>

                      <div className="min-h-40 space-y-3">
                        {tasks
                          .filter(
                            (task) => task.status === column.status
                          )
                          .map((task) => (
                            <div
                              key={task.id}
                              draggable={updatingTaskId !== task.id}
                              onDragStart={(event) =>
                                handleDragStart(event, task.id)
                              }
                              onDragEnd={() => {
                                setDraggedTaskId(null);
                                setActiveDropColumn(null);
                              }}
                              className={`select-none rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition ${
                                updatingTaskId === task.id
                                  ? "cursor-wait opacity-50"
                                  : "cursor-grab active:cursor-grabbing hover:shadow-md"
                              }`}
                            >
                              <p className="font-semibold">
                                {task.title}
                              </p>

                              <span
                                className={`inline-block mb-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-tighter ${
                                  task.category === "exam"
                                    ? "bg-blue-100 text-blue-700"
                                    : task.category === "cat"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {task.category === "exam"
                                  ? "Exam"
                                  : task.category === "cat"
                                    ? "CAT"
                                    : "Other"}
                              </span>

                              <p className="mt-2 text-xs text-slate-500">
                                Assigned to:{" "}
                                {task.employee_name || "Unassigned"}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Due: {task.due_date}
                              </p>

                              {updatingTaskId === task.id && (
                                <p className="mt-2 text-xs text-blue-600">
                                  Updating task...
                                </p>
                              )}
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          <footer className="mt-8 text-center text-xs text-slate-400">
            Employee Task Assignment Board © 2026
          </footer>
        </section>
      </div>
    </main>
  );
}
