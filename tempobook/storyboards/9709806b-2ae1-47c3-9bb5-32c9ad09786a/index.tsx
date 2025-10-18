import RegisterPage from "@/components/auth/RegisterPage";
import { AuthProvider } from "@/contexts/AuthContext";

export default function RegisterPageStoryboard() {
  return (
    <AuthProvider>
      <div className="bg-white min-h-screen">
        <RegisterPage />
      </div>
    </AuthProvider>
  );
}