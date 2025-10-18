import Dashboard from "@/components/Dashboard";
import { AuthProvider } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { saveUser, setCurrentUser } from "@/lib/storage";

export default function DashboardStoryboard() {
  useEffect(() => {
    // Create a demo user for the storyboard
    const demoUser = {
      id: "demo-user-1",
      fullName: "Dr. Sarah Johnson",
      email: "sarah.johnson@hospital.com",
      password: "demo123",
      role: "Doctor" as const,
      department: "General Ward A" as const,
    };

    // Save and set as current user
    const users = JSON.parse(localStorage.getItem("ehr_users") || "[]");
    if (!users.find((u: any) => u.id === demoUser.id)) {
      saveUser(demoUser);
    }
    setCurrentUser(demoUser);
  }, []);

  return (
    <AuthProvider>
      <div className="bg-white min-h-screen">
        <Dashboard />
      </div>
    </AuthProvider>
  );
}
