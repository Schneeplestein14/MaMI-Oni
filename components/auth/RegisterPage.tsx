import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { getUsers, saveUser, verifyDepartmentPasscode } from '@/lib/storage';
import { Role, Department } from '@/types';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('Nurse');
  const [department, setDepartment] = useState<Department>('General Ward A');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const users = getUsers();
    if (users.find(u => u.email === email)) {
      setError('Email already registered');
      return;
    }

    if (!verifyDepartmentPasscode(department, passcode)) {
      setError('Invalid department passcode');
      return;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      fullName,
      email,
      password,
      role,
      department,
    };

    saveUser(newUser);
    login(newUser);
    navigate('/dashboard');
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundImage: 'url(/mami-oni-background.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>
      
      <Card className="w-full max-w-md relative z-10 shadow-2xl bg-white/95 backdrop-blur-md">
        <CardHeader className="space-y-3 text-center">
          <div className="flex justify-center mb-2">
            <img 
              src="/mami-oni-logo-new.png" 
              alt="MAMI ONI Logo" 
              className="h-24 w-auto object-contain"
            />
          </div>
          <CardTitle className="text-2xl font-bold text-blue-600">MAMI ONI Registration</CardTitle>
          <CardDescription className="text-gray-600">
            Create your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select value={role} onValueChange={(value) => setRole(value as Role)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Nurse">Nurse</SelectItem>
                  <SelectItem value="Doctor">Doctor</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Nurse Attendant">Nurse Attendant</SelectItem>
                  <SelectItem value="Head Nurse">Head Nurse</SelectItem>
                  <SelectItem value="Chief Nurse">Chief Nurse</SelectItem>
                  <SelectItem value="Charge Nurse">Charge Nurse</SelectItem>
                  <SelectItem value="Med Tech">Med Tech</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Select value={department} onValueChange={(value) => setDepartment(value as Department)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="General Ward A">General Ward A</SelectItem>
                  <SelectItem value="General Ward B">General Ward B</SelectItem>
                  <SelectItem value="ER">ER</SelectItem>
                  <SelectItem value="Operating/Delivery Room">Operating/Delivery Room</SelectItem>
                  <SelectItem value="Medical-Surgical Ward">Medical-Surgical Ward</SelectItem>
                  <SelectItem value="ICU">ICU (Intensive Care Unit)</SelectItem>
                  <SelectItem value="Internal Medicine Ward">Internal Medicine Ward</SelectItem>
                  <SelectItem value="OB-Pedia Ward">OB-Pedia Ward</SelectItem>
                  <SelectItem value="Oncology Ward">Oncology Ward</SelectItem>
                  <SelectItem value="Hemodialysis Unit">Hemodialysis Unit</SelectItem>
                  <SelectItem value="NICU">NICU (Neonatal Intensive Care Unit)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="passcode">Department Passcode</Label>
              <Input
                id="passcode"
                type="password"
                placeholder="Enter department passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Contact your department head for the passcode
              </p>
            </div>

            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
              Register
            </Button>

            <div className="text-center text-sm">
              Already have an account?{' '}
              <Button
                type="button"
                variant="link"
                className="p-0 text-blue-600"
                onClick={() => navigate('/login')}
              >
                Login here
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}