
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Task {
  id: number;
  title: string;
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

export default function Home() {
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [loading, setLoading] = useState(true);
  const [employeeLoading, setEmployeeLoading] = useState(true);

  const [error, setError] = useState("");
  const [employeeError, setEmployeeError] = useState("");
  const [employeeMessage, setEmployeeMessage] = useState("");
  const [logoutError, setLogoutError] = useState("");

  const [loggingOut, setLoggingOut] = useState(false);
  const [addingEmployee, setAddingEmployee] = useState(false);

  const [employeeForm, setEmployeeForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    department: "",
    job_position: "",
  });

  // LOGOUT FUNCTION
  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setLogoutError(
        err instanceof Error
          ? err.message
          : "Unable to log out. Please try again."
      );
      setLoggingOut(false);
    }
  };

  // LOAD TASKS AND EMPLOYEES
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        if (!session) {
          router.replace("/login");
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error(
            "Backend API URL is missing. Please configure NEXT_PUBLIC_API_URL."
          );
        }

        const baseUrl = apiUrl.replace(/\/$/, "");

        // LOAD TASKS
        const taskResponse = await fetch(`${baseUrl}/api/tasks/`, {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (!taskResponse.ok) {
          const details = await taskResponse.text();

          throw new Error(
            `Django returned an error: ${taskResponse.status}. ${details}`
          );
        }

        const taskData: Task[] = await taskResponse.json();

        if (active) {
          setTasks(taskData);
        }

        // LOAD EMPLOYEES
        try {
          const employeeResponse = await fetch(
            `${baseUrl}/api/employees/`,
            {
              cache: "no-store",
              headers: {
                Authorization: `Bearer ${session.access_token}`,
              },
            }
          );

          if (!employeeResponse.ok) {
            const details = await employeeResponse.text();

            throw new Error(
              `Django returned an error: ${employeeResponse.status}. ${details}`
            );
          }

          const employeeData: Employee[] =
            await employeeResponse.json();

          if (active) {
            setEmployees(employeeData);
            setEmployeeError("");
          }
        } catch (employeeErr) {
          if (active) {
            setEmployeeError(
              employeeErr instanceof Error
                ? employeeErr.message
                : "Unable to load employees."
            );
          }
        } finally {
          if (active) {
            setEmployeeLoading(false);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to retrieve dashboard data."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  // ADD A NEW EMPLOYEE
  const handleAddEmployee = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setAddingEmployee(true);
    setEmployeeError("");
    setEmployeeMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw new Error(sessionError.message);
      }

      if (!session) {
        throw new Error("Please log in again.");
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      if (!apiUrl) {
        throw new Error("Backend API URL is missing.");
      }

      const response = await fetch(
        `${apiUrl.replace(/\/$/, "")}/api/employees/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(employeeForm),
        }
      );

      if (!response.ok) {
        const details = await response.text();

        throw new Error(
          `Unable to add employee. Server response: ${details}`
        );
      }

      const newEmployee: Employee = await response.json();

      setEmployees((previous) => [...previous, newEmployee]);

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
        err instanceof Error
          ? err.message
          : "Unable to add employee."
      );
    } finally {
      setAddingEmployee(false);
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
    total > 0
      ? Math.round((completed / total) * 100)
      : 0;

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
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </header>

          {/* LOGOUT ERROR */}
          {logoutError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {logoutError}
            </div>
          )}

          {/* LOADING STATE */}
          {loading ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-slate-600">
                Loading tasks from Django...
              </p>
            </div>
          ) : error ? (
            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
              <h3 className="font-bold">
                Unable to load tasks
              </h3>

              <p className="mt-2 break-words text-sm">
                {error}
              </p>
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
                    <h3 className="font-bold">
                      Task Progress
                    </h3>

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
                  <h3 className="font-bold">
                    Overdue Tasks
                  </h3>

                  <p className="mt-3 text-3xl font-bold text-red-600">
                    {overdue}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Tasks past their due date.
                  </p>
                </div>
              </div>

              {/* ALL TASKS */}
              <div
                id="tasks"
                className="mt-8 rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-bold">
                  All Tasks
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Tasks retrieved directly from your Django database.
                </p>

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
                        {tasks.map((task) => (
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
              </div>

              {/* EMPLOYEE MANAGEMENT */}
              <div
                id="employees"
                className="mt-8 rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-bold">
                  Employee Management
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Register and view your team members.
                </p>

                {employeeMessage && (
                  <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                    {employeeMessage}
                  </p>
                )}

                {employeeError && (
                  <p className="mt-4 break-words rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {employeeError}
                  </p>
                )}

                {/* ADD EMPLOYEE FORM */}
                <form
                  onSubmit={handleAddEmployee}
                  className="mt-6 grid gap-4 sm:grid-cols-2"
                >
                  <input
                    required
                    type="text"
                    placeholder="Full name"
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
                    placeholder="Email address"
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
                    type="tel"
                    placeholder="Phone number"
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
                    type="text"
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
                    type="text"
                    placeholder="Job position"
                    value={employeeForm.job_position}
                    onChange={(e) =>
                      setEmployeeForm({
                        ...employeeForm,
                        job_position: e.target.value,
                      })
                    }
                    className="rounded-lg border border-slate-300 p-3 sm:col-span-2"
                  />

                  <button
                    type="submit"
                    disabled={addingEmployee}
                    className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                  >
                    {addingEmployee
                      ? "Adding employee..."
                      : "Add Employee"}
                  </button>
                </form>

                {/* EMPLOYEE LIST */}
                <div className="mt-8">
                  <h4 className="font-semibold">
                    Registered Employees ({employees.length})
                  </h4>

                  {employeeLoading ? (
                    <p className="mt-4 text-sm text-slate-500">
                      Loading employees...
                    </p>
                  ) : employees.length === 0 ? (
                    <p className="mt-4 rounded-lg bg-slate-50 p-5 text-center text-slate-500">
                      No employees registered yet.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="border-b bg-slate-50 text-slate-500">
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

                              <td className="p-3">
                                {employee.department}
                              </td>

                              <td className="p-3">
                                {employee.job_position}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* FOOTER */}
          <footer className="mt-8 text-center text-xs text-slate-400">
            Employee Task Assignment Board © 2026
          </footer>
        </section>
      </div>
    </main>
  );
}
