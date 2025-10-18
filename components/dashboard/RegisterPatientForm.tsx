import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { savePatient, updateRoom, calculateBMI } from '@/lib/storage';
import { Room } from '@/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';

interface RegisterPatientFormProps {
  room: Room;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function RegisterPatientForm({ room, onSuccess, onCancel }: RegisterPatientFormProps) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    surname: '',
    firstName: '',
    middleName: '',
    age: '',
    ageUnit: 'years' as 'years' | 'days',
    sex: 'Male' as 'Male' | 'Female' | 'Other',
    weight: '',
    height: '',
    dateOfBirth: '',
    nationality: '',
    civilStatus: '',
    address: '',
    religion: '',
    occupation: '',
    admittingDiagnosis: '',
    finalDiagnosis: '',
    contactNumber: '',
    emergencyContact: '',
    motherName: '',
    motherContact: '',
    fatherName: '',
    fatherContact: '',
    chiefComplaint: '',
    primaryCareProvider: '',
  });
  const [bmi, setBmi] = useState<number | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    if (field === 'weight' || field === 'height') {
      const weight = field === 'weight' ? parseFloat(value) : parseFloat(formData.weight);
      const height = field === 'height' ? parseFloat(value) : parseFloat(formData.height);
      
      if (weight > 0 && height > 0) {
        // BMI = weight(kg) / (height(m))^2
        const heightInMeters = height / 100;
        const calculatedBMI = weight / (heightInMeters * heightInMeters);
        setBmi(parseFloat(calculatedBMI.toFixed(1)));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      alert('❌ User not authenticated');
      return;
    }

    // Convert age to years for storage
    let ageInYears = parseFloat(formData.age);
    if (formData.ageUnit === 'days') {
      ageInYears = parseFloat(formData.age) / 365;
    }

    // Combine name fields
    const fullName = `${formData.surname}, ${formData.firstName} ${formData.middleName}`.trim();

    const newPatient = {
      id: `patient-${Date.now()}`,
      name: fullName,
      surname: formData.surname,
      firstName: formData.firstName,
      middleName: formData.middleName,
      roomId: room.id,
      age: ageInYears,
      sex: formData.sex,
      weight: parseFloat(formData.weight),
      height: parseFloat(formData.height),
      bmi: bmi || undefined,
      dateOfBirth: formData.dateOfBirth,
      nationality: formData.nationality,
      civilStatus: formData.civilStatus,
      address: formData.address,
      religion: formData.religion,
      occupation: formData.occupation,
      admittingDiagnosis: formData.admittingDiagnosis,
      finalDiagnosis: formData.finalDiagnosis,
      admissionDate: new Date().toISOString(),
      contactNumber: formData.contactNumber,
      emergencyContact: formData.emergencyContact,
      motherName: formData.motherName,
      motherContact: formData.motherContact,
      fatherName: formData.fatherName,
      fatherContact: formData.fatherContact,
      chiefComplaint: formData.chiefComplaint,
      primaryCareProvider: formData.primaryCareProvider,
      medicalHistory: '',
      department: user.department, // Add department from logged-in user
    };

    savePatient(newPatient);

    updateRoom({
      ...room,
      status: 'Occupied',
      patientId: newPatient.id,
    });

    onSuccess();
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-600' };
    if (bmi < 25) return { label: 'Normal', color: 'text-green-600' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-yellow-600' };
    return { label: 'Obese', color: 'text-red-600' };
  };

  return (
    <ScrollArea className="h-[70vh]">
      <form onSubmit={handleSubmit} className="space-y-4 pr-4">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label htmlFor="surname">Surname *</Label>
            <Input
              id="surname"
              value={formData.surname}
              onChange={(e) => handleInputChange('surname', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="firstName">First Name *</Label>
            <Input
              id="firstName"
              value={formData.firstName}
              onChange={(e) => handleInputChange('firstName', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="middleName">Middle Name</Label>
            <Input
              id="middleName"
              value={formData.middleName}
              onChange={(e) => handleInputChange('middleName', e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="dateOfBirth">Date of Birth *</Label>
            <Input
              id="dateOfBirth"
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="age">Age *</Label>
            <div className="flex space-x-2">
              <Input
                id="age"
                type="number"
                min="0"
                step="1"
                value={formData.age}
                onChange={(e) => handleInputChange('age', e.target.value)}
                required
                className="flex-1"
              />
              <Select value={formData.ageUnit} onValueChange={(value) => handleInputChange('ageUnit', value)}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="years">Years</SelectItem>
                  <SelectItem value="days">Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="sex">Sex *</Label>
            <Select value={formData.sex} onValueChange={(value) => handleInputChange('sex', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="nationality">Nationality *</Label>
            <Input
              id="nationality"
              value={formData.nationality}
              onChange={(e) => handleInputChange('nationality', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="civilStatus">Civil Status *</Label>
            <Select value={formData.civilStatus} onValueChange={(value) => handleInputChange('civilStatus', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Single">Single</SelectItem>
                <SelectItem value="Married">Married</SelectItem>
                <SelectItem value="Widowed">Widowed</SelectItem>
                <SelectItem value="Divorced">Divorced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="religion">Religion</Label>
            <Input
              id="religion"
              value={formData.religion}
              onChange={(e) => handleInputChange('religion', e.target.value)}
            />
          </div>

          <div className="col-span-2">
            <Label htmlFor="address">Address *</Label>
            <Input
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="occupation">Occupation</Label>
            <Input
              id="occupation"
              value={formData.occupation}
              onChange={(e) => handleInputChange('occupation', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="contactNumber">Contact Number *</Label>
            <Input
              id="contactNumber"
              type="tel"
              value={formData.contactNumber}
              onChange={(e) => handleInputChange('contactNumber', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="weight">Weight (kg) *</Label>
            <Input
              id="weight"
              type="number"
              step="0.1"
              min="0"
              value={formData.weight}
              onChange={(e) => handleInputChange('weight', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="height">Height (cm) *</Label>
            <Input
              id="height"
              type="number"
              step="0.1"
              min="0"
              value={formData.height}
              onChange={(e) => handleInputChange('height', e.target.value)}
              required
            />
          </div>

          <div className="col-span-2">
            <Label htmlFor="primaryCareProvider">Primary Care Provider *</Label>
            <Input
              id="primaryCareProvider"
              value={formData.primaryCareProvider}
              onChange={(e) => handleInputChange('primaryCareProvider', e.target.value)}
              required
            />
          </div>
        </div>

        {bmi && (
          <Alert className="bg-blue-50 border-blue-200">
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
            <AlertDescription>
              <span className="font-semibold">BMI Calculated: {bmi}</span>
              <span className={`ml-2 ${getBMICategory(bmi).color}`}>
                ({getBMICategory(bmi).label})
              </span>
            </AlertDescription>
          </Alert>
        )}

        <div className="col-span-2">
          <Label htmlFor="emergencyContact">Emergency Contact *</Label>
          <Input
            id="emergencyContact"
            value={formData.emergencyContact}
            onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="motherName">Mother's Name</Label>
            <Input
              id="motherName"
              value={formData.motherName}
              onChange={(e) => handleInputChange('motherName', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="motherContact">Mother's Contact</Label>
            <Input
              id="motherContact"
              type="tel"
              value={formData.motherContact}
              onChange={(e) => handleInputChange('motherContact', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="fatherName">Father's Name</Label>
            <Input
              id="fatherName"
              value={formData.fatherName}
              onChange={(e) => handleInputChange('fatherName', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="fatherContact">Father's Contact</Label>
            <Input
              id="fatherContact"
              type="tel"
              value={formData.fatherContact}
              onChange={(e) => handleInputChange('fatherContact', e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="chiefComplaint">Chief Complaint *</Label>
          <Textarea
            id="chiefComplaint"
            value={formData.chiefComplaint}
            onChange={(e) => handleInputChange('chiefComplaint', e.target.value)}
            rows={2}
            required
          />
        </div>

        <div>
          <Label htmlFor="admittingDiagnosis">Admitting Diagnosis *</Label>
          <Textarea
            id="admittingDiagnosis"
            value={formData.admittingDiagnosis}
            onChange={(e) => handleInputChange('admittingDiagnosis', e.target.value)}
            rows={3}
            required
          />
        </div>

        <div>
          <Label htmlFor="finalDiagnosis">Final Diagnosis</Label>
          <Textarea
            id="finalDiagnosis"
            value={formData.finalDiagnosis}
            onChange={(e) => handleInputChange('finalDiagnosis', e.target.value)}
            rows={3}
          />
        </div>

        <div className="flex justify-end space-x-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">
            Register Patient
          </Button>
        </div>
      </form>
    </ScrollArea>
  );
}