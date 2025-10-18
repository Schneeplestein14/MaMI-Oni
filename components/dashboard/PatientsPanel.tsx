import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { getPatients, getRooms, updateRoom, removePatient, updatePatient, getPatientsByDepartment, getArchivedPatientsByDepartment } from '@/lib/storage';
import { Patient } from '@/types';
import { Search, User, Activity, UserMinus, Archive } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import PatientDetailsDialog from './PatientDetailsDialog';

interface PatientsPanelProps {
  showArchived?: boolean;
}

export default function PatientsPanel({ showArchived = false }: PatientsPanelProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadPatients();
  }, [showArchived]);

  const loadPatients = () => {
    if (!user) return;
    
    const filtered = showArchived 
      ? getArchivedPatientsByDepartment(user.department)
      : getPatientsByDepartment(user.department);
    setPatients(filtered);
  };

  const handleDischargePatient = (patient: Patient) => {
    // Free up the room
    if (patient.roomId) {
      const rooms = getRooms();
      const room = rooms.find(r => r.id === patient.roomId);
      if (room) {
        updateRoom({
          ...room,
          status: 'Available',
          patientId: undefined,
        });
      }
    }
    
    // Archive patient with discharge date
    const updatedPatient = {
      ...patient,
      archived: true,
      dischargeDate: new Date().toISOString(),
      roomId: undefined, // Remove room assignment
    };
    
    updatePatient(updatedPatient);
    
    // Force immediate reload
    setTimeout(() => {
      loadPatients();
    }, 100);
    
    // Close the dialog if it's open
    setDialogOpen(false);
    setSelectedPatient(null);
    
    alert(`✅ ${patient.name} has been discharged and moved to Archive.`);
  };

  const canDischarge = user?.role === 'Doctor' || user?.role === 'Head Nurse' || user?.role === 'Nurse';

  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getBMICategory = (bmi?: number) => {
    if (!bmi) return { label: 'N/A', color: 'secondary' };
    if (bmi < 18.5) return { label: 'Underweight', color: 'blue' };
    if (bmi < 25) return { label: 'Normal', color: 'green' };
    if (bmi < 30) return { label: 'Overweight', color: 'yellow' };
    return { label: 'Obese', color: 'red' };
  };

  const getRoomNumber = (roomId?: string) => {
    if (!roomId) return 'Unassigned';
    const rooms = getRooms();
    const room = rooms.find(r => r.id === roomId);
    return room ? `Room ${room.number}` : 'Unassigned';
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            {showArchived && <Archive className="h-5 w-5 mr-2" />}
            {showArchived ? 'Archived Patients' : 'Patient Management'}
          </CardTitle>
          <CardDescription>
            {showArchived ? 'View discharged patient records' : 'View and manage patient records'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <Search className="h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search patients by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPatients.map((patient) => {
              const bmiCategory = getBMICategory(patient.bmi);
              return (
                <Card key={patient.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-100 p-2 rounded-full">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{patient.name}</h3>
                          <p className="text-sm text-gray-500">{patient.id}</p>
                        </div>
                      </div>
                      {showArchived && <Badge variant="secondary">Archived</Badge>}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Age:</span>
                        <span className="font-medium">{patient.age} years</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Sex:</span>
                        <span className="font-medium">{patient.sex}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Room:</span>
                        <span className="font-medium">{getRoomNumber(patient.roomId)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">BMI:</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{patient.bmi || 'N/A'}</span>
                          <Badge variant="secondary" className="text-xs">
                            {bmiCategory.label}
                          </Badge>
                        </div>
                      </div>
                      {showArchived && patient.dischargeDate && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Discharged:</span>
                          <span className="font-medium text-xs">
                            {new Date(patient.dischargeDate).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2 mt-4">
                      <Button 
                        className="flex-1" 
                        variant="outline"
                        onClick={() => {
                          setSelectedPatient(patient);
                          setDialogOpen(true);
                        }}
                      >
                        View Details
                      </Button>

                      {!showArchived && canDischarge && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Discharge Patient</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to discharge {patient.name}? This will free up their room and move them to the Archive.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDischargePatient(patient)}>
                                Discharge
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredPatients.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>{showArchived ? 'No archived patients' : 'No patients found'}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Patient Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          {selectedPatient && (
            <PatientDetailsDialog 
              patient={selectedPatient} 
              onUpdate={() => {
                loadPatients();
                setDialogOpen(false);
              }} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}