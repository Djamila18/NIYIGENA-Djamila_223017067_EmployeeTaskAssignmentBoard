
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

interface Task {
  id: number;
  title: string;
  status: "pending" | "in_progress" | "completed";
  due_date: string;
  is_overdue: boolean;
  employee_name?: string;
}

export default function EmployeeDashboard() {
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTasks() {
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

        if (session.user.app_metadata?.role !== "employee") {
          router.replace("/dashboard");
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error(
            "Backend API URL is missing. Please configure NEXT_PUBLIC_API_URL."
          );
        }

        const response = await fetch(
          `${apiUrl.replace(/\/$/, "")}/api/tasks/`,
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Your session is not authorized by the backend."
              : response.status === 403
              ? "You do not have permission to view these tasks."
              : "Could not retrieve your tasks."
          );
        }

        const data: Task[] = await response.json();

        if (active) {
          setTasks(data);
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-blue-700">
            Employee Task Board
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            My assigned tasks
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          Logout
        </button>
      </header>

      <section className="mx-auto mt-8 max-w-5xl rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">My Tasks</h2>

        <p className="mt-1 text-sm text-slate-500">
          View the tasks assigned to you.
        </p>

        {loading ? (
          <p className="mt-6 text-slate-500">
            Loading tasks...
          </p>
        ) : message ? (
          <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {message}
          </p>
        ) : tasks.length === 0 ? (
          <p className="mt-6 rounded-lg bg-slate-50 p-4 text-slate-500">
            No tasks found.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3">Task</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Deadline</th>
                </tr>
              </thead>

              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id} className="border-b">
                    <td className="p-3 font-semibold">
                      {task.title}
                    </td>

                    <td className="p-3">
                      {task.due_date}
                    </td>

                    <td className="p-3">
                      {task.status.replace("_", " ")}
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
    </main>
  );
}
