import LoginPage from "@/components/auth/LoginPage";
import { AuthProvider } from "@/contexts/AuthContext";

export default function LoginPageStoryboard() {
  return (
    <AuthProvider>
      <div className="bg-white min-h-screen">
        <LoginPage />
      </div>
    </AuthProvider>
  );
}