import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getRooms, getPatients, savePatient, updateRoom, calculateBMI, updatePatient } from '@/lib/storage';
import { Room, Patient } from '@/types';
import { Bed, Plus, LogOut, CheckCircle } from 'lucide-react';
import RegisterPatientForm from './RegisterPatientForm';
import PatientDetailsDialog from './PatientDetailsDialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';

export default function RoomsPanel() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isPatientDialogOpen, setIsPatientDialogOpen] = useState(false);
  const [dischargeConfirmOpen, setDischargeConfirmOpen] = useState(false);
  const [roomToDischarge, setRoomToDischarge] = useState<Room | null>(null);
  const [dischargeSuccessOpen, setDischargeSuccessOpen] = useState(false);
  const [dischargedPatientName, setDischargedPatientName] = useState('');

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = () => {
    // CRITICAL: Only load rooms for the current user's department
    if (user?.department) {
      const departmentRooms = getRooms(user.department);
      setRooms(departmentRooms);
    } else {
      setRooms([]);
    }
    
    setPatients(getPatients());
  };

  const getPatientInRoom = (roomId: string) => {
    return patients.find(p => p.roomId === roomId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Occupied':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Maintenance':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleRoomClick = (room: Room, e: React.MouseEvent) => {
    // Don't open dialog if clicking the discharge button
    if ((e.target as HTMLElement).closest('button')) {
      return;
    }

    if (room.status === 'Available') {
      setSelectedRoom(room);
      setIsDialogOpen(true);
    } else if (room.status === 'Occupied') {
      const patient = getPatientInRoom(room.id);
      if (patient) {
        setSelectedPatient(patient);
        setIsPatientDialogOpen(true);
      }
    }
  };

  const handleDischargeClick = (room: Room, e: React.MouseEvent) => {
    e.stopPropagation();
    setRoomToDischarge(room);
    setDischargeConfirmOpen(true);
  };

  const handleConfirmDischarge = () => {
    if (!roomToDischarge) return;
    
    const patient = getPatientInRoom(roomToDischarge.id);
    if (!patient) return;

    // Update patient with discharge date and archive
    const updatedPatient = {
      ...patient,
      dischargeDate: new Date().toISOString(),
      archived: true,
      roomId: undefined,
    };
    updatePatient(updatedPatient);

    // Update room to available
    updateRoom({
      ...roomToDischarge,
      status: 'Available',
      patientId: undefined,
    });

    setDischargedPatientName(patient.name);
    setDischargeConfirmOpen(false);
    setRoomToDischarge(null);
    loadData();
    
    // Show success dialog
    setDischargeSuccessOpen(true);
  };

  const handlePatientRegistered = () => {
    loadData();
    setIsDialogOpen(false);
    setSelectedRoom(null);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Room Availability Map</CardTitle>
          <CardDescription>Rooms 101-110 • Click on available rooms to register a patient • Click occupied rooms to view patient details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {rooms.map((room) => {
              const patient = getPatientInRoom(room.id);
              return (
                <Card
                  key={room.id}
                  className={`cursor-pointer transition-all hover:shadow-lg ${
                    room.status === 'Available' || room.status === 'Occupied' ? 'hover:scale-105' : ''
                  }`}
                  onClick={(e) => handleRoomClick(room, e)}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`p-3 rounded-full ${
                        room.status === 'Available' ? 'bg-green-100' :
                        room.status === 'Occupied' ? 'bg-blue-100' : 'bg-yellow-100'
                      }`}>
                        <Bed className={`h-6 w-6 ${
                          room.status === 'Available' ? 'text-green-600' :
                          room.status === 'Occupied' ? 'text-blue-600' : 'text-yellow-600'
                        }`} />
                      </div>
                      
                      <div className="text-center w-full">
                        <p className="font-bold text-lg">Room {room.number}</p>
                        {room.name && room.name !== `Room ${room.number}` && (
                          <p className="text-xs text-gray-600 mt-1">{room.name}</p>
                        )}
                        <Badge className={`mt-2 ${getStatusColor(room.status)}`}>
                          {room.status}
                        </Badge>
                      </div>

                      {patient && (
                        <>
                          <div className="text-center w-full pt-2 border-t">
                            <p className="text-xs text-gray-600">Patient:</p>
                            <p className="text-sm font-medium truncate">{patient.name}</p>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="w-full"
                            onClick={(e) => handleDischargeClick(room, e)}
                          >
                            <LogOut className="h-4 w-4 mr-2" />
                            Discharge
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Available</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>Occupied</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span>Maintenance</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Register Patient Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Register New Patient - Room {selectedRoom?.number}</DialogTitle>
          </DialogHeader>
          {selectedRoom && (
            <RegisterPatientForm
              room={selectedRoom}
              onSuccess={handlePatientRegistered}
              onCancel={() => setIsDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Patient Details Dialog */}
      <Dialog open={isPatientDialogOpen} onOpenChange={setIsPatientDialogOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          {selectedPatient && (
            <PatientDetailsDialog 
              patient={selectedPatient} 
              onUpdate={() => {
                loadData();
                setIsPatientDialogOpen(false);
              }} 
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Discharge Confirmation Dialog */}
      <Dialog open={dischargeConfirmOpen} onOpenChange={setDischargeConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Patient Discharge</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              Are you sure you want to discharge{' '}
              <span className="font-semibold text-gray-900">
                {roomToDischarge && getPatientInRoom(roomToDischarge.id)?.name}
              </span>{' '}
              from Room {roomToDischarge?.number}?
            </p>
            <p className="text-sm text-gray-500 mt-2">
              This action will mark the patient as discharged and free up the room.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDischargeConfirmOpen(false);
                setRoomToDischarge(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDischarge}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Confirm Discharge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discharge Success Dialog */}
      <Dialog open={dischargeSuccessOpen} onOpenChange={setDischargeSuccessOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-green-600">
              <CheckCircle className="h-6 w-6 mr-2" />
              Patient Discharged Successfully
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription>
                <p className="font-semibold text-green-900">
                  {dischargedPatientName}
                </p>
                <p className="text-sm text-green-700 mt-1">
                  has been successfully discharged. The room is now available for new admissions.
                </p>
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button onClick={() => setDischargeSuccessOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}