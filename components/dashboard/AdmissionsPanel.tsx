import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsValue } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { getAdmissions, saveAdmission, updateAdmission, getPatients } from '@/lib/storage';
import { Admission } from '@/types';
import { ClipboardList, CheckCircle, XCircle, Clock, Plus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Department } from '@/types';

export default function AdmissionsPanel() {
  const { user } = useAuth();
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState<Admission | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [activeTab, setActiveTab] = useState<'requests' | 'admissions'>('requests');
  const [newAdmissionData, setNewAdmissionData] = useState({
    patientName: '',
    reason: '',
    department: user?.department || 'General Ward A' as Department,
  });

  useEffect(() => {
    loadAdmissions();
  }, []);

  const loadAdmissions = () => {
    setAdmissions(getAdmissions());
  };

  const handleCreateAdmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const newAdmission: Admission = {
      id: `admission-${Date.now()}`,
      patientId: `patient-pending-${Date.now()}`,
      patientName: newAdmissionData.patientName,
      requestedBy: user.id,
      requestedByName: user.fullName,
      department: newAdmissionData.department,
      status: 'Pending',
      timestamp: new Date().toISOString(),
    };

    saveAdmission(newAdmission);
    setNewAdmissionData({ patientName: '', reason: '', department: user?.department || 'General Ward A' as Department });
    setIsCreateDialogOpen(false);
    loadAdmissions();
  };

  const handleAccept = (admission: Admission) => {
    updateAdmission({
      ...admission,
      status: 'Accepted',
    });
    loadAdmissions();
  };

  const handleReject = (admission: Admission) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    updateAdmission({
      ...admission,
      status: 'Rejected',
      rejectionReason: rejectionReason,
    });
    setRejectionReason('');
    setSelectedAdmission(null);
    loadAdmissions();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case 'Accepted':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Accepted</Badge>;
      case 'Rejected':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const canManageAdmissions = user?.role === 'Doctor' || user?.role === 'Nurse' || user?.role === 'Chief Nurse' || user?.role === 'Charge Nurse' || user?.role === 'Admin';
  const myDepartmentRequests = admissions.filter(a => a.department === user?.department && a.status === 'Pending');
  const otherDepartmentRequests = admissions.filter(a => a.department !== user?.department && a.status === 'Pending');
  const allAdmissions = admissions.filter(a => a.status !== 'Pending');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Admission Management</CardTitle>
              <CardDescription>Review and manage patient admission requests</CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Request
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Admission Request</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateAdmission} className="space-y-4">
                  <div>
                    <Label htmlFor="patientName">Patient Name</Label>
                    <Input
                      id="patientName"
                      value={newAdmissionData.patientName}
                      onChange={(e) => setNewAdmissionData(prev => ({ ...prev, patientName: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="department">Department</Label>
                    <Select 
                      value={newAdmissionData.department} 
                      onValueChange={(value) => setNewAdmissionData(prev => ({ ...prev, department: value as Department }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="General Ward A">General Ward A</SelectItem>
                        <SelectItem value="General Ward B">General Ward B</SelectItem>
                        <SelectItem value="ER">ER</SelectItem>
                        <SelectItem value="Operating/Delivery Room">Operating/Delivery Room</SelectItem>
                        <SelectItem value="Medical-Surgical Ward">Medical-Surgical Ward</SelectItem>
                        <SelectItem value="ICU">ICU</SelectItem>
                        <SelectItem value="Internal Medicine Ward">Internal Medicine Ward</SelectItem>
                        <SelectItem value="OB-Pedia Ward">OB-Pedia Ward</SelectItem>
                        <SelectItem value="Oncology Ward">Oncology Ward</SelectItem>
                        <SelectItem value="Hemodialysis Unit">Hemodialysis Unit</SelectItem>
                        <SelectItem value="NICU">NICU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="reason">Reason for Admission</Label>
                    <Textarea
                      id="reason"
                      value={newAdmissionData.reason}
                      onChange={(e) => setNewAdmissionData(prev => ({ ...prev, reason: e.target.value }))}
                      rows={3}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Submit Request</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'requests' | 'admissions')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="requests">
                New Requests ({myDepartmentRequests.length + otherDepartmentRequests.length})
              </TabsTrigger>
              <TabsTrigger value="admissions">
                Admissions ({allAdmissions.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="requests" className="mt-4">
              {myDepartmentRequests.length === 0 && otherDepartmentRequests.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending requests</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {myDepartmentRequests.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3 text-blue-600">My Department Requests</h3>
                      <div className="space-y-4">
                        {myDepartmentRequests.map((admission) => (
                          <Card key={admission.id}>
                            <CardContent className="pt-6">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-3 mb-2">
                                    <h3 className="font-semibold text-lg">{admission.patientName}</h3>
                                    {getStatusBadge(admission.status)}
                                    <Badge variant="outline">{admission.department}</Badge>
                                  </div>
                                  <p className="text-sm text-gray-600">
                                    Requested by: <span className="font-medium">{admission.requestedByName}</span>
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    Date: {new Date(admission.timestamp).toLocaleString()}
                                  </p>
                                </div>

                                {canManageAdmissions && (
                                  <div className="flex space-x-2 ml-4">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-green-600 border-green-600 hover:bg-green-50"
                                      onClick={() => handleAccept(admission)}
                                    >
                                      <CheckCircle className="h-4 w-4 mr-1" />
                                      Accept
                                    </Button>
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="text-red-600 border-red-600 hover:bg-red-50"
                                          onClick={() => setSelectedAdmission(admission)}
                                        >
                                          <XCircle className="h-4 w-4 mr-1" />
                                          Reject
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent>
                                        <DialogHeader>
                                          <DialogTitle>Reject Admission Request</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4">
                                          <p className="text-sm text-gray-600">
                                            Patient: <span className="font-semibold">{admission.patientName}</span>
                                          </p>
                                          <div>
                                            <Label htmlFor="rejectionReason">Reason for Rejection *</Label>
                                            <Textarea
                                              id="rejectionReason"
                                              value={rejectionReason}
                                              onChange={(e) => setRejectionReason(e.target.value)}
                                              rows={3}
                                              placeholder="Provide a clear reason for rejection..."
                                              required
                                            />
                                          </div>
                                          <div className="flex justify-end space-x-2">
                                            <Button variant="outline" onClick={() => {
                                              setSelectedAdmission(null);
                                              setRejectionReason('');
                                            }}>
                                              Cancel
                                            </Button>
                                            <Button
                                              variant="destructive"
                                              onClick={() => handleReject(admission)}
                                            >
                                              Confirm Rejection
                                            </Button>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {otherDepartmentRequests.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3 text-gray-600">Other Department Requests</h3>
                      <div className="space-y-4">
                        {otherDepartmentRequests.map((admission) => (
                          <Card key={admission.id} className="bg-gray-50">
                            <CardContent className="pt-6">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-3 mb-2">
                                    <h3 className="font-semibold text-lg">{admission.patientName}</h3>
                                    {getStatusBadge(admission.status)}
                                    <Badge variant="outline">{admission.department}</Badge>
                                  </div>
                                  <p className="text-sm text-gray-600">
                                    Requested by: <span className="font-medium">{admission.requestedByName}</span>
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    Date: {new Date(admission.timestamp).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="admissions" className="mt-4">
              {allAdmissions.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No admissions yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {allAdmissions.map((admission) => (
                    <Card key={admission.id}>
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-semibold text-lg">{admission.patientName}</h3>
                              {getStatusBadge(admission.status)}
                              <Badge variant="outline">{admission.department}</Badge>
                            </div>
                            <p className="text-sm text-gray-600">
                              Requested by: <span className="font-medium">{admission.requestedByName}</span>
                            </p>
                            <p className="text-sm text-gray-600">
                              Date: {new Date(admission.timestamp).toLocaleString()}
                            </p>
                            {admission.rejectionReason && (
                              <Alert className="mt-3 bg-red-50 border-red-200">
                                <AlertDescription>
                                  <span className="font-semibold">Rejection Reason:</span> {admission.rejectionReason}
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}