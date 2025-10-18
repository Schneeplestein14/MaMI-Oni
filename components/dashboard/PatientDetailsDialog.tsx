import { Patient, MedicationEntry, IVFluidEntry, IntakeOutputEntry, VitalSigns, LabOrder, LabTest, ImagingRequest, LabResult } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Calendar, User, Activity, MapPin, Pill, Droplet, FileText, Stethoscope, FlaskConical, MessageSquare, AlertCircle, Bell, Printer, Edit, Save, X, Plus } from 'lucide-react';
import { getRooms, getMessages, saveMessage } from '@/lib/storage';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface PatientDetailsDialogProps {
  patient: Patient;
  onUpdate: () => void;
}

const LAB_TESTS: LabTest[] = [
  {
    category: 'Hematology (Blood Tests)',
    tests: [
      'Complete Blood Count (CBC)',
      'Hemoglobin (Hb)',
      'Hematocrit (Hct)',
      'White Blood Cell Count (WBC)',
      'Platelet Count',
      'Reticulocyte Count',
      'Erythrocyte Sedimentation Rate (ESR)',
      'C-Reactive Protein (CRP)',
      'Peripheral Blood Smear',
      'Coagulation Profile (PT/INR, aPTT)',
      'D-Dimer',
      'Fibrinogen'
    ]
  },
  {
    category: 'Clinical Chemistry (Blood Chemistry)',
    tests: [
      'Basic Metabolic Panel (BMP)',
      'Comprehensive Metabolic Panel (CMP)',
      'Glucose (Fasting/Random)',
      'HbA1c (Glycated Hemoglobin)',
      'Lipid Panel (Total Cholesterol, HDL, LDL, Triglycerides)',
      'Liver Function Tests (ALT, AST, ALP, Bilirubin, Albumin)',
      'Renal Function Tests (BUN, Creatinine, eGFR)',
      'Electrolytes (Sodium, Potassium, Chloride, Bicarbonate)',
      'Calcium, Phosphorus, Magnesium',
      'Uric Acid',
      'Lactate Dehydrogenase (LDH)',
      'Amylase & Lipase',
      'Troponin',
      'Creatine Kinase (CK) & CK-MB'
    ]
  },
  {
    category: 'Urinalysis & Urine Tests',
    tests: [
      'Routine Urinalysis (UA)',
      'Urine Culture & Sensitivity',
      'Urine Protein (Microalbumin, Total Protein)',
      'Urine Pregnancy Test (hCG)',
      'Urine Drug Screen',
      'Urine Electrolytes',
      'Urine Creatinine Clearance'
    ]
  },
  {
    category: 'Microbiology & Infectious Disease',
    tests: [
      'Blood Culture',
      'Sputum Culture',
      'Throat Swab Culture',
      'Stool Culture',
      'Wound Culture',
      'Rapid Antigen Tests (Strep, Flu, RSV, SARS-CoV-2)',
      'Serology Tests (HIV, Hepatitis B/C, Syphilis – RPR/VDRL)',
      'Tuberculosis Tests (PPD Skin Test, Quantiferon Gold)',
      'Malaria Smear',
      'Urine Antigen Tests (Legionella, Pneumococcal)'
    ]
  },
  {
    category: 'Endocrinology & Hormone Tests',
    tests: [
      'Thyroid Function Tests (TSH, Free T4, Free T3)',
      'Cortisol',
      'Prolactin',
      'Testosterone / Estradiol',
      'Follicle-Stimulating Hormone (FSH)',
      'Luteinizing Hormone (LH)',
      'Parathyroid Hormone (PTH)',
      'Insulin',
      'Vitamin D (25-OH)'
    ]
  },
  {
    category: 'Immunology & Autoimmune Tests',
    tests: [
      'Antinuclear Antibody (ANA)',
      'Rheumatoid Factor (RF)',
      'Anti-CCP Antibody',
      'Complement Levels (C3, C4)',
      'Immunoglobulins (IgG, IgA, IgM, IgE)',
      'Allergy Testing (RAST, Specific IgE)'
    ]
  },
  {
    category: 'Tumor Markers & Cancer Screening',
    tests: [
      'PSA (Prostate-Specific Antigen)',
      'CA-125',
      'CEA (Carcinoembryonic Antigen)',
      'AFP (Alpha-Fetoprotein)',
      'CA 19-9',
      'Beta-hCG (for tumor monitoring)'
    ]
  },
  {
    category: 'Blood Bank & Transfusion Medicine',
    tests: [
      'Blood Typing (ABO & Rh)',
      'Antibody Screen',
      'Crossmatch',
      'Direct Antiglobulin Test (DAT / Coombs Test)'
    ]
  },
  {
    category: 'Toxicology',
    tests: [
      'Serum Drug Levels (e.g., Digoxin, Phenytoin, Lithium)',
      'Alcohol (Ethanol) Level',
      'Acetaminophen Level',
      'Salicylate Level',
      'Heavy Metals (Lead, Mercury, Arsenic)'
    ]
  },
  {
    category: 'Genetic & Molecular Testing',
    tests: [
      'Chromosomal Analysis (Karyotype)',
      'PCR Tests (e.g., for viruses, genetic mutations)',
      'BRCA1/BRCA2 Testing',
      'Newborn Screening Panels'
    ]
  }
];

// Vital Signs Normal Ranges
const VITAL_RANGES = {
  bloodPressureSystolic: { min: 90, max: 120, unit: 'mmHg' },
  bloodPressureDiastolic: { min: 60, max: 80, unit: 'mmHg' },
  heartRate: { min: 60, max: 100, unit: 'bpm' },
  temperature: { min: 36.1, max: 37.2, unit: '°C' },
  respiratoryRate: { min: 12, max: 20, unit: '/min' },
  oxygenSaturation: { min: 95, max: 100, unit: '%' },
};

export default function PatientDetailsDialog({ patient, onUpdate }: PatientDetailsDialogProps) {
  const { user } = useAuth();
  const [isEditingDemographics, setIsEditingDemographics] = useState(false);
  const [editedPatient, setEditedPatient] = useState(patient);
  const [medications, setMedications] = useState<MedicationEntry[]>([]);
  const [ivFluids, setIVFluids] = useState<IVFluidEntry[]>([]);
  const [intakeOutput, setIntakeOutput] = useState<IntakeOutputEntry[]>([]);
  const [vitals, setVitals] = useState<VitalSigns[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrder[]>([]);
  const [imagingRequests, setImagingRequests] = useState<ImagingRequest[]>([]);
  const [labResults, setLabResults] = useState<LabResult[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedTests, setSelectedTests] = useState<{ [key: string]: boolean }>({});
  const [functionalAssessment, setFunctionalAssessment] = useState<any>({});
  const [physicalAssessment, setPhysicalAssessment] = useState<any>({});
  const [medicationRows, setMedicationRows] = useState<any[]>([]);
  const [ivFluidRows, setIVFluidRows] = useState<any[]>([]);
  const [inputTab, setInputTab] = useState<'input' | 'output'>('input');
  const [notesTab, setNotesTab] = useState<'doctor' | 'nurse'>('doctor');
  const [doctorNotes, setDoctorNotes] = useState<any[]>([]);
  const [nurseNotes, setNurseNotes] = useState<any[]>([]);
  const [pendingNotes, setPendingNotes] = useState<any[]>([]);
  const [newDoctorNote, setNewDoctorNote] = useState('');
  const [newNurseNote, setNewNurseNote] = useState('');
  const [newPendingNote, setNewPendingNote] = useState('');
  const [newVitalSigns, setNewVitalSigns] = useState({
    bloodPressureSystolic: '',
    bloodPressureDiastolic: '',
    heartRate: '',
    temperature: '',
    respiratoryRate: '',
    oxygenSaturation: '',
    painScale: '',
  });
  const [historyData, setHistoryData] = useState({
    pastMedicalHistory: '',
    presentMedicalHistory: '',
    familyHistory: '',
    allergies: '',
    vaccinations: '',
  });
  const [vitalAlerts, setVitalAlerts] = useState<string[]>([]);
  const [labsTab, setLabsTab] = useState<'orders' | 'results' | 'imaging-request' | 'imaging-results'>('orders');
  const [selectedImagingType, setSelectedImagingType] = useState<string>('');
  const [selectedImagingSubTypes, setSelectedImagingSubTypes] = useState<string[]>([]);
  const [customImagingType, setCustomImagingType] = useState('');
  const [imagingResultData, setImagingResultData] = useState({
    radiologistName: '',
    interpretation: '',
    feedback: '',
    imageFile: null as File | null,
  });
  const [newMedication, setNewMedication] = useState({
    date: '',
    genericName: '',
    brandName: '',
    dosage: '',
    route: '',
    frequency: '',
    startTime: '',
    nurseOnDuty: '',
    verifyingNurse: '',
    nurseNotes: '',
  });
  const [medicationSchedules, setMedicationSchedules] = useState<any[]>([]);
  const [newIVFluid, setNewIVFluid] = useState({
    dateTime: '',
    ivFluid: '',
    volume: '',
    infusionRate: '',
    bottleNumber: '',
    nurse: '',
    prescriber: '',
    notes: '',
  });
  const [ivFluidEntries, setIVFluidEntries] = useState<any[]>([]);
  const [intakeOutputData, setIntakeOutputData] = useState<any>({});
  const [dietData, setDietData] = useState({
    diet: [] as string[],
    dietOther: '',
    parenteralNutrition: [] as string[],
    parenteralOther: '',
    enteralNutrition: [] as string[],
    enteralOther: '',
  });

  // UPDATED ACCESS CONTROL
  // All nurses (Staff, Head, Chief, Charge) can access Vitals, Medications, IV Fluids, I/O
  // Attending Nurse can ONLY access IV Fluids
  const isNurse = ['Staff Nurse', 'Head Nurse', 'Chief Nurse', 'Charge Nurse'].includes(user?.role || '');
  const isAttendingNurse = user?.role === 'Attending Nurse';
  const canEdit = isNurse; // All nurses except Attending can edit
  const canViewOnly = user?.role === 'Nurse Attendant';
  const isDoctor = user?.role === 'Doctor';
  const isMedTech = user?.role === 'Med Tech';
  const canVoidOrDelete = ['Admin', 'Manager'].includes(user?.role || '');

  // Tab access control
  const canAccessTab = (tabName: string) => {
    if (isAttendingNurse) {
      // Attending Nurse can ONLY access IV Fluids
      return tabName === 'ivfluids';
    }
    // All other users can access all tabs
    return true;
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePrintTab = (tabName: string) => {
    // Get the current tab content
    const printContent = document.querySelector(`[data-state="active"]`);
    if (!printContent) {
      window.print();
      return;
    }

    const printWindow = window.open('', '', 'width=800,height=600');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Patient Record - ${patient.name}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
              h2 { color: #666; margin-top: 20px; }
              table { width: 100%; border-collapse: collapse; margin: 15px 0; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; font-weight: bold; }
              .info-row { margin: 10px 0; }
              .label { font-weight: bold; display: inline-block; width: 150px; }
              .value { display: inline-block; }
            </style>
          </head>
          <body>
            <h1>Patient: ${patient.name}</h1>
            <div class="info-row">
              <span class="label">Age:</span>
              <span class="value">${patient.age} years</span>
            </div>
            <div class="info-row">
              <span class="label">Sex:</span>
              <span class="value">${patient.sex}</span>
            </div>
            <div class="info-row">
              <span class="label">Room:</span>
              <span class="value">${getRoomNumber(patient.roomId)}</span>
            </div>
            <hr>
            ${printContent.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const handleSaveDemographics = () => {
    // Recalculate BMI if weight or height changed
    if (editedPatient.weight && editedPatient.height) {
      const heightInMeters = editedPatient.height / 100;
      const calculatedBMI = editedPatient.weight / (heightInMeters * heightInMeters);
      editedPatient.bmi = parseFloat(calculatedBMI.toFixed(1));
    }
    
    updatePatient(editedPatient);
    setIsEditingDemographics(false);
    onUpdate();
    alert('✅ Patient demographics updated successfully');
  };

  const updatePatient = (updatedPatient: Patient) => {
    // Get all patients from localStorage
    const allPatients = JSON.parse(localStorage.getItem('ehr_patients') || '[]');
    const patientIndex = allPatients.findIndex((p: Patient) => p.id === updatedPatient.id);
    
    if (patientIndex !== -1) {
      allPatients[patientIndex] = updatedPatient;
      localStorage.setItem('ehr_patients', JSON.stringify(allPatients));
    }
    
    // Update the current patient object
    Object.assign(patient, updatedPatient);
  };

  useEffect(() => {
    loadPatientData();
  }, [patient.id]);

  const loadPatientData = () => {
    // Load from localStorage
    const storedMeds = JSON.parse(localStorage.getItem(`medications_${patient.id}`) || '[]');
    const storedIV = JSON.parse(localStorage.getItem(`ivfluids_${patient.id}`) || '[]');
    const storedIO = JSON.parse(localStorage.getItem(`intakeoutput_${patient.id}`) || '[]');
    const storedVitals = JSON.parse(localStorage.getItem(`vitals_${patient.id}`) || '[]');
    const storedLabs = JSON.parse(localStorage.getItem(`labs_${patient.id}`) || '[]');
    const storedMessages = JSON.parse(localStorage.getItem(`patient_messages_${patient.id}`) || '[]');
    const storedDoctorNotes = JSON.parse(localStorage.getItem(`doctor_notes_${patient.id}`) || '[]');
    const storedNurseNotes = JSON.parse(localStorage.getItem(`nurse_notes_${patient.id}`) || '[]');
    const storedPendingNotes = JSON.parse(localStorage.getItem(`pending_notes_${patient.id}`) || '[]');
    const storedFunctional = JSON.parse(localStorage.getItem(`functional_${patient.id}`) || '{}');
    const storedPhysical = JSON.parse(localStorage.getItem(`physical_${patient.id}`) || '{}');
    const storedHistory = JSON.parse(localStorage.getItem(`history_${patient.id}`) || '{}');
    const storedImagingRequests = JSON.parse(localStorage.getItem(`imaging_requests_${patient.id}`) || '[]');
    const storedLabResults = JSON.parse(localStorage.getItem(`lab_results_${patient.id}`) || '[]');
    const storedMedicationSchedules = JSON.parse(localStorage.getItem(`medication_schedules_${patient.id}`) || '[]');
    const storedIVFluidEntries = JSON.parse(localStorage.getItem(`ivfluid_entries_${patient.id}`) || '[]');
    const storedIOData = JSON.parse(localStorage.getItem(`io_data_${patient.id}`) || '{}');
    const storedDiet = JSON.parse(localStorage.getItem(`diet_${patient.id}`) || '{}');
    
    setMedications(storedMeds);
    setIVFluids(storedIV);
    setIntakeOutput(storedIO);
    setVitals(storedVitals);
    setLabOrders(storedLabs);
    setMessages(storedMessages);
    setDoctorNotes(storedDoctorNotes);
    setNurseNotes(storedNurseNotes);
    setPendingNotes(storedPendingNotes);
    setFunctionalAssessment(storedFunctional);
    setPhysicalAssessment(storedPhysical);
    setHistoryData(storedHistory);
    setImagingRequests(storedImagingRequests);
    setLabResults(storedLabResults);
    setMedicationSchedules(storedMedicationSchedules);
    setIVFluidEntries(storedIVFluidEntries);
    setIntakeOutputData(storedIOData);
    setDietData(storedDiet.diet ? storedDiet : {
      diet: [],
      dietOther: '',
      parenteralNutrition: [],
      parenteralOther: '',
      enteralNutrition: [],
      enteralOther: '',
    });
  };

  const savePatientData = (key: string, data: any) => {
    localStorage.setItem(`${key}_${patient.id}`, JSON.stringify(data));
  };

  const checkVitalRange = (value: number, vitalType: keyof typeof VITAL_RANGES): boolean => {
    const range = VITAL_RANGES[vitalType];
    return value >= range.min && value <= range.max;
  };

  const handleAddVitalSigns = () => {
    if (!user) return;

    const alerts: string[] = [];
    const systolic = parseFloat(newVitalSigns.bloodPressureSystolic);
    const diastolic = parseFloat(newVitalSigns.bloodPressureDiastolic);
    const heartRate = parseFloat(newVitalSigns.heartRate);
    const temp = parseFloat(newVitalSigns.temperature);
    const respRate = parseFloat(newVitalSigns.respiratoryRate);
    const o2Sat = parseFloat(newVitalSigns.oxygenSaturation);
    const painScale = parseFloat(newVitalSigns.painScale);

    // Check each vital sign
    if (systolic && !checkVitalRange(systolic, 'bloodPressureSystolic')) {
      alerts.push(`Blood Pressure (Systolic): ${systolic} mmHg is outside normal range (${VITAL_RANGES.bloodPressureSystolic.min}-${VITAL_RANGES.bloodPressureSystolic.max} mmHg)`);
    }
    if (diastolic && !checkVitalRange(diastolic, 'bloodPressureDiastolic')) {
      alerts.push(`Blood Pressure (Diastolic): ${diastolic} mmHg is outside normal range (${VITAL_RANGES.bloodPressureDiastolic.min}-${VITAL_RANGES.bloodPressureDiastolic.max} mmHg)`);
    }
    if (heartRate && !checkVitalRange(heartRate, 'heartRate')) {
      alerts.push(`Heart Rate: ${heartRate} bpm is outside normal range (${VITAL_RANGES.heartRate.min}-${VITAL_RANGES.heartRate.max} bpm)`);
    }
    if (temp && !checkVitalRange(temp, 'temperature')) {
      alerts.push(`Temperature: ${temp}°C is outside normal range (${VITAL_RANGES.temperature.min}-${VITAL_RANGES.temperature.max}°C)`);
    }
    if (respRate && !checkVitalRange(respRate, 'respiratoryRate')) {
      alerts.push(`Respiratory Rate: ${respRate}/min is outside normal range (${VITAL_RANGES.respiratoryRate.min}-${VITAL_RANGES.respiratoryRate.max}/min)`);
    }
    if (o2Sat && !checkVitalRange(o2Sat, 'oxygenSaturation')) {
      alerts.push(`Oxygen Saturation: ${o2Sat}% is outside normal range (${VITAL_RANGES.oxygenSaturation.min}-${VITAL_RANGES.oxygenSaturation.max}%)`);
    }

    const newVital: VitalSigns = {
      id: `vital-${Date.now()}`,
      patientId: patient.id,
      dateTime: new Date().toISOString(),
      bloodPressure: `${systolic || '-'}/${diastolic || '-'}`,
      heartRate: heartRate?.toString() || '-',
      temperature: temp?.toString() || '-',
      respiratoryRate: respRate?.toString() || '-',
      oxygenSaturation: o2Sat?.toString() || '-',
      painScale: painScale?.toString() || '-',
      recordedBy: user.fullName,
    };

    const updated = [newVital, ...vitals];
    setVitals(updated);
    savePatientData('vitals', updated);

    // Store alerts if any
    if (alerts.length > 0) {
      setVitalAlerts(alerts);
      // Store notification for nurses
      const notification = {
        id: `notif-${Date.now()}`,
        patientId: patient.id,
        patientName: patient.name,
        alerts,
        timestamp: new Date().toISOString(),
        acknowledgedBy: [],
      };
      const existingNotifs = JSON.parse(localStorage.getItem('vital_notifications') || '[]');
      localStorage.setItem('vital_notifications', JSON.stringify([notification, ...existingNotifs]));
    } else {
      setVitalAlerts([]);
    }

    // Reset form
    setNewVitalSigns({
      bloodPressureSystolic: '',
      bloodPressureDiastolic: '',
      heartRate: '',
      temperature: '',
      respiratoryRate: '',
      oxygenSaturation: '',
      painScale: '',
    });
  };

  const getVitalStatus = (value: string, vitalType: keyof typeof VITAL_RANGES): 'normal' | 'abnormal' => {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || value === '-') return 'normal';
    return checkVitalRange(numValue, vitalType) ? 'normal' : 'abnormal';
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !user) return;
    
    const message = {
      id: `msg-${Date.now()}`,
      senderId: user.id,
      senderName: user.fullName,
      senderRole: user.role,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
    };
    
    const updated = [...messages, message];
    setMessages(updated);
    savePatientData('patient_messages', updated);
    setNewMessage('');
  };

  const handleLabOrderSubmit = () => {
    if (!user) return;
    
    const newOrder: LabOrder = {
      id: `lab-${Date.now()}`,
      patientId: patient.id,
      orderedBy: user.fullName,
      orderedDate: new Date().toISOString(),
      tests: selectedTests,
    };
    
    const updated = [...labOrders, newOrder];
    setLabOrders(updated);
    savePatientData('labs', updated);
    setSelectedTests({});
  };

  const handleImagingRequestSubmit = () => {
    if (!user) return;
    
    const imagingType = selectedImagingType === 'Others' ? customImagingType : selectedImagingType;
    
    if (!imagingType || selectedImagingSubTypes.length === 0) {
      alert('Please select imaging type and at least one sub-type');
      return;
    }

    const newRequests = selectedImagingSubTypes.map(subType => ({
      id: `imaging-${Date.now()}-${Math.random()}`,
      patientId: patient.id,
      requestedBy: user.fullName,
      requestedDate: new Date().toISOString(),
      imagingType: imagingType as any,
      subType,
      status: 'Pending' as const,
    }));

    const updated = [...imagingRequests, ...newRequests];
    setImagingRequests(updated);
    savePatientData('imaging_requests', updated);
    setSelectedImagingType('');
    setCustomImagingType('');
    setSelectedImagingSubTypes([]);
  };

  const handleImagingResultUpload = (requestId: string) => {
    if (!user || !imagingResultData.radiologistName || !imagingResultData.interpretation) {
      alert('Please fill in all required fields');
      return;
    }

    const updated = imagingRequests.map(req => {
      if (req.id === requestId) {
        return {
          ...req,
          status: 'Completed' as const,
          result: {
            uploadedBy: user.fullName,
            radiologistName: imagingResultData.radiologistName,
            datePosted: new Date().toISOString(),
            imageUrl: imagingResultData.imageFile ? URL.createObjectURL(imagingResultData.imageFile) : undefined,
            interpretation: imagingResultData.interpretation,
            feedback: imagingResultData.feedback,
          },
        };
      }
      return req;
    });

    setImagingRequests(updated);
    savePatientData('imaging_requests', updated);
    setImagingResultData({
      radiologistName: '',
      interpretation: '',
      feedback: '',
      imageFile: null,
    });
    alert('Imaging result uploaded successfully!');
  };

  const getImagingSubOptions = (type: string) => {
    switch (type) {
      case 'MRI':
        return ['Brain', 'Spine', 'Abdomen', 'Pelvis', 'Extremities'];
      case 'CT Scan':
        return ['Head', 'Chest', 'Abdomen', 'Pelvis', 'Whole Body'];
      case 'X-Ray':
        return ['Chest', 'Abdomen', 'Extremities', 'Skull', 'Spine'];
      case 'Ultrasound':
        return ['Abdomen', 'Pelvis', 'OB', 'Thyroid', 'Breast'];
      default:
        return [];
    }
  };

  const handleAddDoctorNote = () => {
    if (!newDoctorNote.trim() || !user) return;
    
    const note = {
      id: `note-${Date.now()}`,
      content: newDoctorNote.trim(),
      author: user.fullName,
      timestamp: new Date().toISOString(),
    };
    
    const updated = [...doctorNotes, note];
    setDoctorNotes(updated);
    savePatientData('doctor_notes', updated);
    setNewDoctorNote('');
  };

  const handleAddNurseNote = () => {
    if (!newNurseNote.trim() || !user) return;
    
    const note = {
      id: `note-${Date.now()}`,
      content: newNurseNote.trim(),
      author: user.fullName,
      timestamp: new Date().toISOString(),
    };
    
    const updated = [...nurseNotes, note];
    setNurseNotes(updated);
    savePatientData('nurse_notes', updated);
    setNewNurseNote('');
  };

  const handleAddPendingNote = () => {
    if (!newPendingNote.trim() || !user) return;
    
    const note = {
      id: `note-${Date.now()}`,
      content: newPendingNote.trim(),
      author: user.fullName,
      timestamp: new Date().toISOString(),
      forNextShift: true,
    };
    
    const updated = [...pendingNotes, note];
    setPendingNotes(updated);
    savePatientData('pending_notes', updated);
    setNewPendingNote('');
  };

  const handleAddIVFluid = () => {
    if (!user || !newIVFluid.ivFluid) return;
    
    const entry = {
      id: `iv-${Date.now()}`,
      patientId: patient.id,
      dateTime: newIVFluid.dateTime || new Date().toISOString(),
      ivFluid: newIVFluid.ivFluid,
      volume: newIVFluid.volume,
      infusionRate: newIVFluid.infusionRate,
      bottleNumber: newIVFluid.bottleNumber,
      nurse: newIVFluid.nurse || user.fullName,
      prescriber: newIVFluid.prescriber,
      notes: newIVFluid.notes,
    };
    
    const updated = [...ivFluidEntries, entry];
    setIVFluidEntries(updated);
    savePatientData('ivfluid_entries', updated);
    
    setNewIVFluid({
      dateTime: '',
      ivFluid: '',
      volume: '',
      infusionRate: '',
      bottleNumber: '',
      nurse: '',
      prescriber: '',
      notes: '',
    });
  };

  const handleSaveIntakeOutput = () => {
    savePatientData('io_data', intakeOutputData);
    alert('Intake/Output data saved successfully!');
  };

  const handleIOChange = (field: string, value: any) => {
    setIntakeOutputData((prev: any) => ({ ...prev, [field]: value }));
  };

  const getRoomNumber = (roomId?: string) => {
    if (!roomId) return 'Unassigned';
    const rooms = getRooms();
    const room = rooms.find(r => r.id === roomId);
    return room ? `Room ${room.number}` : 'Unassigned';
  };

  const getBMICategory = (bmi?: number) => {
    if (!bmi) return { label: 'N/A', color: 'secondary' };
    if (bmi < 18.5) return { label: 'Underweight', color: 'blue' };
    if (bmi < 25) return { label: 'Normal', color: 'green' };
    if (bmi < 30) return { label: 'Overweight', color: 'yellow' };
    return { label: 'Obese', color: 'red' };
  };

  const bmiCategory = getBMICategory(patient.bmi);

  const handleSaveFunctionalAssessment = () => {
    savePatientData('functional', functionalAssessment);
    alert('Functional assessment saved successfully!');
  };

  const handleSavePhysicalAssessment = () => {
    savePatientData('physical', physicalAssessment);
    alert('Physical assessment saved successfully!');
  };

  const handleFunctionalChange = (field: string, value: any) => {
    setFunctionalAssessment((prev: any) => ({ ...prev, [field]: value }));
  };

  const handlePhysicalChange = (field: string, value: any) => {
    setPhysicalAssessment((prev: any) => {
      const updated = { ...prev, [field]: value };
      // Auto-save on every change
      savePatientData('physical', updated);
      return updated;
    });
  };

  const handleSaveHistory = () => {
    savePatientData('history', historyData);
    alert('Medical history saved successfully!');
  };

  const calculateNextDoses = (startTime: string, frequency: string): string[] => {
    if (!startTime) return [];
    
    const [hours, minutes] = startTime.split(':').map(Number);
    const startMinutes = hours * 60 + minutes;
    const doses: string[] = [];
    
    let interval = 0;
    switch (frequency) {
      case 'BID': interval = 12 * 60; break;
      case 'Q2': interval = 2 * 60; break;
      case 'Q4': interval = 4 * 60; break;
      case 'Q6': interval = 6 * 60; break;
      case 'Q8': interval = 8 * 60; break;
      case 'Q12': interval = 12 * 60; break;
      default: return [];
    }
    
    let currentMinutes = startMinutes;
    const addedTimes = new Set<string>();
    
    while (doses.length < 10) {
      const h = Math.floor(currentMinutes / 60) % 24;
      const m = currentMinutes % 60;
      const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      
      // Only add if not already added (prevents duplicates)
      if (!addedTimes.has(timeStr)) {
        doses.push(timeStr);
        addedTimes.add(timeStr);
      }
      
      currentMinutes += interval;
      
      // Break if we've gone through more than 24 hours
      if (currentMinutes - startMinutes > 24 * 60) break;
    }
    
    return doses;
  };

  const handleAddMedication = () => {
    if (!user || !newMedication.genericName || !newMedication.frequency) return;
    
    const schedule = {
      id: `med-${Date.now()}`,
      patientId: patient.id,
      date: newMedication.date || new Date().toISOString().split('T')[0],
      genericName: newMedication.genericName,
      brandName: newMedication.brandName,
      dosage: newMedication.dosage,
      route: newMedication.route,
      frequency: newMedication.frequency,
      startTime: newMedication.startTime,
      scheduledTimes: newMedication.frequency === 'PRN' ? [] : calculateNextDoses(newMedication.startTime, newMedication.frequency),
      administrationLog: {},
      addedBy: user.fullName,
      addedDate: new Date().toISOString(),
      nurseOnDuty: newMedication.nurseOnDuty,
      verifyingNurse: newMedication.verifyingNurse,
      nurseNotes: newMedication.nurseNotes,
    };
    
    const updated = [...medicationSchedules, schedule];
    setMedicationSchedules(updated);
    savePatientData('medication_schedules', updated);
    
    setNewMedication({
      date: '',
      genericName: '',
      brandName: '',
      dosage: '',
      route: '',
      frequency: '',
      startTime: '',
      nurseOnDuty: '',
      verifyingNurse: '',
      nurseNotes: '',
    });
  };

  const handleMedicationAdministered = (scheduleId: string, time: string) => {
    if (!user) return;
    
    const updated = medicationSchedules.map(schedule => {
      if (schedule.id === scheduleId) {
        return {
          ...schedule,
          administrationLog: {
            ...schedule.administrationLog,
            [time]: {
              administered: true,
              nurse: user.fullName,
              timestamp: new Date().toISOString(),
            }
          }
        };
      }
      return schedule;
    });
    
    setMedicationSchedules(updated);
    savePatientData('medication_schedules', updated);
  };

  const handleDietChange = (category: 'diet' | 'parenteralNutrition' | 'enteralNutrition', item: string, checked: boolean) => {
    setDietData(prev => {
      const updated = {
        ...prev,
        [category]: checked 
          ? [...prev[category], item]
          : prev[category].filter((i: string) => i !== item)
      };
      savePatientData('diet', updated);
      return updated;
    });
  };

  const handleDietOtherChange = (field: 'dietOther' | 'parenteralOther' | 'enteralOther', value: string) => {
    setDietData(prev => {
      const updated = { ...prev, [field]: value };
      savePatientData('diet', updated);
      return updated;
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-3 rounded-full">
                <User className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{patient.name}</h2>
                <p className="text-sm text-gray-500">{patient.age} years • {patient.sex} • {getRoomNumber(patient.roomId)}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
              <Printer className="h-4 w-4 mr-2" />
              Print All
            </Button>
          </div>
        </DialogTitle>
      </DialogHeader>

      <div className="mt-4">
        <Tabs defaultValue={isAttendingNurse ? "ivfluids" : "demographics"} className="w-full">
          <TabsList className="grid w-full grid-cols-11">
            {canAccessTab('demographics') && <TabsTrigger value="demographics">Demographics</TabsTrigger>}
            {canAccessTab('history') && <TabsTrigger value="history">History</TabsTrigger>}
            {canAccessTab('vitals') && <TabsTrigger value="vitals">Vitals</TabsTrigger>}
            {canAccessTab('medications') && <TabsTrigger value="medications">Medications</TabsTrigger>}
            <TabsTrigger value="ivfluids">IV Fluids</TabsTrigger>
            {canAccessTab('io') && <TabsTrigger value="io">I/O</TabsTrigger>}
            {canAccessTab('diet') && <TabsTrigger value="diet">Diet</TabsTrigger>}
            {canAccessTab('physical') && <TabsTrigger value="physical">Physical</TabsTrigger>}
            {canAccessTab('laboratory') && <TabsTrigger value="laboratory">Labs & Imaging</TabsTrigger>}
            {canAccessTab('functional') && <TabsTrigger value="functional">Functional</TabsTrigger>}
            {canAccessTab('notes') && <TabsTrigger value="notes">Notes</TabsTrigger>}
          </TabsList>

          {/* Demographics Tab */}
          {canAccessTab('demographics') && (
            <TabsContent value="demographics" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Patient Demographics</CardTitle>
                    <div className="flex space-x-2 no-print">
                      <Button variant="outline" size="sm" onClick={() => handlePrintTab('demographics')}>
                        <Printer className="h-4 w-4 mr-2" />
                        Print
                      </Button>
                      {(canEdit || isDoctor) && !isEditingDemographics && (
                        <Button variant="outline" size="sm" onClick={() => setIsEditingDemographics(true)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Profile
                        </Button>
                      )}
                      {isEditingDemographics && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => {
                            setEditedPatient(patient);
                            setIsEditingDemographics(false);
                          }}>
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                          </Button>
                          <Button size="sm" onClick={handleSaveDemographics}>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Full Name</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.name}
                          onChange={(e) => setEditedPatient({...editedPatient, name: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Date of Birth</label>
                      {isEditingDemographics ? (
                        <Input 
                          type="date"
                          value={editedPatient.dateOfBirth || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, dateOfBirth: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.dateOfBirth || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Age</label>
                      {isEditingDemographics ? (
                        <Input 
                          type="number"
                          value={editedPatient.age}
                          onChange={(e) => setEditedPatient({...editedPatient, age: parseInt(e.target.value)})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.age} years</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Sex</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.sex}
                          onChange={(e) => setEditedPatient({...editedPatient, sex: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.sex}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Nationality</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.nationality || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, nationality: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.nationality || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Civil Status</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.civilStatus || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, civilStatus: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.civilStatus || 'N/A'}</p>
                      )}
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium text-gray-600">Address</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.address || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, address: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.address || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Religion</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.religion || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, religion: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.religion || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Occupation</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.occupation || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, occupation: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.occupation || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Weight (kg)</label>
                      {isEditingDemographics ? (
                        <Input 
                          type="number"
                          value={editedPatient.weight}
                          onChange={(e) => setEditedPatient({...editedPatient, weight: parseFloat(e.target.value)})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.weight} kg</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Height (cm)</label>
                      {isEditingDemographics ? (
                        <Input 
                          type="number"
                          value={editedPatient.height}
                          onChange={(e) => setEditedPatient({...editedPatient, height: parseFloat(e.target.value)})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.height} cm</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">BMI</label>
                      <div className="flex items-center space-x-2">
                        <p className="text-lg font-semibold">{patient.bmi || 'N/A'}</p>
                        <Badge variant="secondary">{bmiCategory.label}</Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Admission Date</label>
                      <p className="text-lg font-semibold">
                        {new Date(patient.admissionDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium text-gray-600">Primary Care Provider</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.primaryCareProvider || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, primaryCareProvider: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.primaryCareProvider || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Contact Number</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.contactNumber}
                          onChange={(e) => setEditedPatient({...editedPatient, contactNumber: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.contactNumber}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Emergency Contact</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.emergencyContact}
                          onChange={(e) => setEditedPatient({...editedPatient, emergencyContact: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.emergencyContact}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Mother's Name</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.motherName || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, motherName: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.motherName || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Mother's Contact</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.motherContact || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, motherContact: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.motherContact || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Father's Name</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.fatherName || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, fatherName: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.fatherName || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Father's Contact</label>
                      {isEditingDemographics ? (
                        <Input 
                          value={editedPatient.fatherContact || ''}
                          onChange={(e) => setEditedPatient({...editedPatient, fatherContact: e.target.value})}
                        />
                      ) : (
                        <p className="text-lg font-semibold">{patient.fatherContact || 'N/A'}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className="text-sm font-medium text-gray-600">Chief Complaint</label>
                    {isEditingDemographics ? (
                      <Textarea
                        value={editedPatient.chiefComplaint}
                        onChange={(e) => setEditedPatient({...editedPatient, chiefComplaint: e.target.value})}
                        rows={3}
                      />
                    ) : (
                      <div className="bg-gray-50 p-4 rounded-lg mt-2">
                        <p className="text-sm whitespace-pre-wrap">{patient.chiefComplaint || 'N/A'}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <label className="text-sm font-medium text-gray-600">Admitting Diagnosis</label>
                    {isEditingDemographics ? (
                      <Textarea
                        value={editedPatient.admittingDiagnosis}
                        onChange={(e) => setEditedPatient({...editedPatient, admittingDiagnosis: e.target.value})}
                        rows={3}
                      />
                    ) : (
                      <div className="bg-gray-50 p-4 rounded-lg mt-2">
                        <p className="text-sm whitespace-pre-wrap">{patient.admittingDiagnosis || 'N/A'}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <label className="text-sm font-medium text-gray-600">Final Diagnosis</label>
                    {isEditingDemographics ? (
                      <Textarea
                        value={editedPatient.finalDiagnosis || ''}
                        onChange={(e) => setEditedPatient({...editedPatient, finalDiagnosis: e.target.value})}
                        rows={3}
                      />
                    ) : (
                      <div className="bg-gray-50 p-4 rounded-lg mt-2">
                        <p className="text-sm whitespace-pre-wrap">{patient.finalDiagnosis || 'N/A'}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* History Tab */}
          {canAccessTab('history') && (
            <TabsContent value="history" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center">
                      <Activity className="h-5 w-5 mr-2" />
                      Medical History
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Chief Complaint</label>
                    <div className="bg-gray-50 p-4 rounded-lg mt-2">
                      <p className="text-sm whitespace-pre-wrap">{patient.chiefComplaint || 'N/A'}</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600">Past Medical History</label>
                    <Textarea 
                      placeholder="Enter past medical history..."
                      className="mt-2"
                      rows={4}
                      value={historyData.pastMedicalHistory}
                      onChange={(e) => setHistoryData(prev => ({ ...prev, pastMedicalHistory: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600">Present Medical History</label>
                    <Textarea 
                      placeholder="Enter present medical history..."
                      className="mt-2"
                      rows={4}
                      value={historyData.presentMedicalHistory}
                      onChange={(e) => setHistoryData(prev => ({ ...prev, presentMedicalHistory: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600">Family History</label>
                    <Textarea 
                      placeholder="Enter family history..."
                      className="mt-2"
                      rows={4}
                      value={historyData.familyHistory}
                      onChange={(e) => setHistoryData(prev => ({ ...prev, familyHistory: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600">Allergies</label>
                    <Textarea 
                      placeholder="Enter known allergies..."
                      className="mt-2"
                      rows={3}
                      value={historyData.allergies}
                      onChange={(e) => setHistoryData(prev => ({ ...prev, allergies: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600">Vaccinations</label>
                    <Textarea 
                      placeholder="Enter vaccination history..."
                      className="mt-2"
                      rows={4}
                      value={historyData.vaccinations}
                      onChange={(e) => setHistoryData(prev => ({ ...prev, vaccinations: e.target.value }))}
                    />
                  </div>

                  <Button onClick={handleSaveHistory} className="w-full">Save History</Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Vitals Tab */}
          {canAccessTab('vitals') && (
            <TabsContent value="vitals" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <Stethoscope className="h-5 w-5 mr-2" />
                      Vital Signs Monitoring
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={() => handlePrintTab('vitals')} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Alert Banner */}
                  {vitalAlerts.length > 0 && (
                    <Alert variant="destructive" className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="font-semibold mb-2 flex items-center">
                          <Bell className="h-4 w-4 mr-2" />
                          ABNORMAL VITAL SIGNS DETECTED - Nurse Alert Triggered
                        </div>
                        <ul className="list-disc ml-4 space-y-1">
                          {vitalAlerts.map((alert, idx) => (
                            <li key={idx} className="text-sm">{alert}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Normal Ranges Reference */}
                  <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
                    <h4 className="font-semibold mb-3 text-blue-900">Normal Ranges Reference</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                      <div>
                        <span className="font-medium">Blood Pressure:</span>
                        <p className="text-blue-700">120/80 mmHg</p>
                      </div>
                      <div>
                        <span className="font-medium">Heart Rate:</span>
                        <p className="text-blue-700">60-100 bpm</p>
                      </div>
                      <div>
                        <span className="font-medium">Temperature:</span>
                        <p className="text-blue-700">36.1-37.2°C</p>
                      </div>
                      <div>
                        <span className="font-medium">Respiratory Rate:</span>
                        <p className="text-blue-700">12-20 /min</p>
                      </div>
                      <div>
                        <span className="font-medium">Oxygen Saturation:</span>
                        <p className="text-blue-700">95-100%</p>
                      </div>
                    </div>
                  </div>

                  {/* Add New Vital Signs */}
                  {canEdit && (
                    <div className="mb-6 p-4 border rounded-lg bg-gray-50">
                      <h4 className="font-semibold mb-4">Record New Vital Signs</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Blood Pressure (Systolic)</Label>
                          <Input
                            type="number"
                            placeholder="120"
                            value={newVitalSigns.bloodPressureSystolic}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, bloodPressureSystolic: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">mmHg</p>
                        </div>
                        <div>
                          <Label>Blood Pressure (Diastolic)</Label>
                          <Input
                            type="number"
                            placeholder="80"
                            value={newVitalSigns.bloodPressureDiastolic}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, bloodPressureDiastolic: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">mmHg</p>
                        </div>
                        <div>
                          <Label>Heart Rate</Label>
                          <Input
                            type="number"
                            placeholder="75"
                            value={newVitalSigns.heartRate}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, heartRate: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">bpm</p>
                        </div>
                        <div>
                          <Label>Temperature</Label>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="36.5"
                            value={newVitalSigns.temperature}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, temperature: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">°C</p>
                        </div>
                        <div>
                          <Label>Respiratory Rate</Label>
                          <Input
                            type="number"
                            placeholder="16"
                            value={newVitalSigns.respiratoryRate}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, respiratoryRate: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">/min</p>
                        </div>
                        <div>
                          <Label>Oxygen Saturation</Label>
                          <Input
                            type="number"
                            placeholder="98"
                            value={newVitalSigns.oxygenSaturation}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, oxygenSaturation: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">%</p>
                        </div>
                        <div>
                          <Label>Pain Scale (0-10)</Label>
                          <Input
                            type="number"
                            min="0"
                            max="10"
                            step="1"
                            placeholder="0-10"
                            value={newVitalSigns.painScale}
                            onChange={(e) => setNewVitalSigns(prev => ({ ...prev, painScale: e.target.value }))}
                          />
                          <p className="text-xs text-gray-500 mt-1">0 = No pain, 10 = Worst pain</p>
                        </div>
                      </div>
                      <Button onClick={handleAddVitalSigns} className="w-full mt-4">
                        <Activity className="h-4 w-4 mr-2" />
                        Record Vital Signs
                      </Button>
                    </div>
                  )}

                  {/* Vital Signs History */}
                  <div>
                    <h4 className="font-semibold mb-4">Vital Signs History</h4>
                    {vitals.length === 0 ? (
                      <p className="text-center py-8 text-gray-500">No vital signs recorded yet</p>
                    ) : (
                      <ScrollArea className="h-[400px]">
                        <div className="space-y-3">
                          {vitals.map((vital) => {
                            const bpParts = vital.bloodPressure.split('/');
                            const systolic = bpParts[0];
                            const diastolic = bpParts[1];
                            const bpSystolicStatus = getVitalStatus(systolic, 'bloodPressureSystolic');
                            const bpDiastolicStatus = getVitalStatus(diastolic, 'bloodPressureDiastolic');
                            const hrStatus = getVitalStatus(vital.heartRate, 'heartRate');
                            const tempStatus = getVitalStatus(vital.temperature, 'temperature');
                            const rrStatus = getVitalStatus(vital.respiratoryRate, 'respiratoryRate');
                            const o2Status = getVitalStatus(vital.oxygenSaturation, 'oxygenSaturation');
                            const painStatus = getVitalStatus(vital.painScale, 'painScale');
                            
                            const hasAbnormal = [bpSystolicStatus, bpDiastolicStatus, hrStatus, tempStatus, rrStatus, o2Status, painStatus].includes('abnormal');

                            return (
                              <Card key={vital.id} className={hasAbnormal ? 'border-red-300 bg-red-50' : ''}>
                                <CardContent className="pt-4">
                                  <div className="flex justify-between items-start mb-3">
                                    <div>
                                      <p className="font-semibold text-sm">{vital.recordedBy}</p>
                                      <p className="text-xs text-gray-600">
                                        {new Date(vital.dateTime).toLocaleString()}
                                      </p>
                                    </div>
                                    {hasAbnormal && (
                                      <Badge variant="destructive" className="flex items-center">
                                        <AlertCircle className="h-3 w-3 mr-1" />
                                        Abnormal
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                    <div className={bpSystolicStatus === 'abnormal' || bpDiastolicStatus === 'abnormal' ? 'text-red-700 font-semibold' : ''}>
                                      <span className="text-gray-600">BP:</span> {vital.bloodPressure} mmHg
                                    </div>
                                    <div className={hrStatus === 'abnormal' ? 'text-red-700 font-semibold' : ''}>
                                      <span className="text-gray-600">HR:</span> {vital.heartRate} bpm
                                    </div>
                                    <div className={tempStatus === 'abnormal' ? 'text-red-700 font-semibold' : ''}>
                                      <span className="text-gray-600">Temp:</span> {vital.temperature}°C
                                    </div>
                                    <div className={rrStatus === 'abnormal' ? 'text-red-700 font-semibold' : ''}>
                                      <span className="text-gray-600">RR:</span> {vital.respiratoryRate}/min
                                    </div>
                                    <div className={o2Status === 'abnormal' ? 'text-red-700 font-semibold' : ''}>
                                      <span className="text-gray-600">O2 Sat:</span> {vital.oxygenSaturation}%
                                    </div>
                                    {vital.painScale && vital.painScale !== '-' && (
                                      <div>
                                        <span className="text-gray-600">Pain:</span> {vital.painScale}/10
                                      </div>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Medications Tab */}
          {canAccessTab('medications') && (
            <TabsContent value="medications" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <Pill className="h-5 w-5 mr-2" />
                      Medication Chart
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {canEdit && (
                    <div className="mb-6 p-4 border rounded-lg bg-gray-50">
                      <h4 className="font-semibold mb-4">Add New Medication</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <Label>Date</Label>
                          <Input
                            type="date"
                            value={newMedication.date}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, date: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Generic Name *</Label>
                          <Input
                            placeholder="Generic name"
                            value={newMedication.genericName}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, genericName: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Brand Name</Label>
                          <Input
                            placeholder="Brand name"
                            value={newMedication.brandName}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, brandName: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Dosage</Label>
                          <Input
                            placeholder="50mg"
                            value={newMedication.dosage}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, dosage: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Route</Label>
                          <Select value={newMedication.route} onValueChange={(value) => setNewMedication(prev => ({ ...prev, route: value }))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Route" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="IV">IV</SelectItem>
                              <SelectItem value="PO">PO</SelectItem>
                              <SelectItem value="IM">IM</SelectItem>
                              <SelectItem value="SC">SC</SelectItem>
                              <SelectItem value="Topical">Topical</SelectItem>
                              <SelectItem value="Inhalation">Inhalation</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Frequency *</Label>
                          <Select value={newMedication.frequency} onValueChange={(value) => setNewMedication(prev => ({ ...prev, frequency: value }))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Frequency" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PRN">PRN (As Needed)</SelectItem>
                              <SelectItem value="BID">BID (Twice Daily)</SelectItem>
                              <SelectItem value="Q2">Q2 (Every 2 hours)</SelectItem>
                              <SelectItem value="Q4">Q4 (Every 4 hours)</SelectItem>
                              <SelectItem value="Q6">Q6 (Every 6 hours)</SelectItem>
                              <SelectItem value="Q8">Q8 (Every 8 hours)</SelectItem>
                              <SelectItem value="Q12">Q12 (Every 12 hours)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {newMedication.frequency && newMedication.frequency !== 'PRN' && (
                          <div>
                            <Label>Start Time *</Label>
                            <Input
                              type="time"
                              value={newMedication.startTime}
                              onChange={(e) => setNewMedication(prev => ({ ...prev, startTime: e.target.value }))}
                            />
                          </div>
                        )}
                        <div>
                          <Label>Nurse on Duty</Label>
                          <Input
                            placeholder="Nurse name"
                            value={newMedication.nurseOnDuty}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, nurseOnDuty: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Verifying Nurse</Label>
                          <Input
                            placeholder="Verifying nurse"
                            value={newMedication.verifyingNurse}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, verifyingNurse: e.target.value }))}
                          />
                        </div>
                        <div className="col-span-2 md:col-span-4">
                          <Label>Nurse's Notes</Label>
                          <Textarea
                            placeholder="Enter notes..."
                            value={newMedication.nurseNotes}
                            onChange={(e) => setNewMedication(prev => ({ ...prev, nurseNotes: e.target.value }))}
                            rows={2}
                          />
                        </div>
                      </div>
                      <Button onClick={handleAddMedication} className="w-full mt-4">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Medication
                      </Button>
                    </div>
                  )}

                  <div>
                    <h4 className="font-semibold mb-4">Active Medications</h4>
                    {medicationSchedules.length === 0 ? (
                      <p className="text-center py-8 text-gray-500">No medications scheduled yet</p>
                    ) : (
                      <ScrollArea className="h-[500px]">
                        <div className="space-y-4">
                          {medicationSchedules.map((schedule) => (
                            <Card key={schedule.id}>
                              <CardContent className="pt-4">
                                <div className="mb-3">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <p className="font-semibold text-lg">{schedule.genericName}</p>
                                      {schedule.brandName && (
                                        <p className="text-sm text-gray-600">({schedule.brandName})</p>
                                      )}
                                    </div>
                                    <Badge>{schedule.frequency}</Badge>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                                    <div>
                                      <span className="font-medium">Dosage:</span> {schedule.dosage}
                                    </div>
                                    <div>
                                      <span className="font-medium">Route:</span> {schedule.route}
                                    </div>
                                    <div>
                                      <span className="font-medium">Date:</span> {schedule.date}
                                    </div>
                                  </div>
                                  {schedule.nurseOnDuty && (
                                    <div className="mt-2 text-sm">
                                      <span className="font-medium">Nurse on Duty:</span> {schedule.nurseOnDuty}
                                    </div>
                                  )}
                                  {schedule.verifyingNurse && (
                                    <div className="text-sm">
                                      <span className="font-medium">Verifying Nurse:</span> {schedule.verifyingNurse}
                                    </div>
                                  )}
                                  {schedule.nurseNotes && (
                                    <div className="mt-2 text-sm">
                                      <span className="font-medium">Notes:</span> {schedule.nurseNotes}
                                    </div>
                                  )}
                                  <p className="text-xs text-gray-500 mt-2">Added by: {schedule.addedBy}</p>
                                </div>

                                {schedule.frequency === 'PRN' ? (
                                  <div>
                                    <h5 className="font-semibold text-sm mb-3">24-Hour Administration Log</h5>
                                    <div className="grid grid-cols-6 gap-2">
                                      {Array.from({ length: 24 }, (_, i) => {
                                        const hour = i;
                                        const ampm = hour < 12 ? 'AM' : 'PM';
                                        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                                        const timeKey = `${i.toString().padStart(2, '0')}:00`;
                                        const isAdministered = schedule.administrationLog?.[timeKey]?.administered;
                                        return (
                                          <div key={`${schedule.id}-${timeKey}`} className="text-center">
                                            <p className="text-xs mb-1 font-medium">{displayHour}:00 {ampm}</p>
                                            {canEdit ? (
                                              <Checkbox
                                                id={`${schedule.id}-${timeKey}`}
                                                checked={isAdministered || false}
                                                onCheckedChange={() => handleMedicationAdministered(schedule.id, timeKey)}
                                              />
                                            ) : (
                                              <div className={`h-5 w-5 mx-auto rounded ${isAdministered ? 'bg-green-500' : 'bg-gray-200'}`} />
                                            )}
                                            {isAdministered && (
                                              <p className="text-xs text-gray-600 mt-1">
                                                {schedule.administrationLog[timeKey].nurse.split(' ')[0]}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <h5 className="font-semibold text-sm mb-3">Scheduled Doses</h5>
                                    <div className="grid grid-cols-4 md:grid-cols-6 gap-3">
                                      {schedule.scheduledTimes?.map((time: string, idx: number) => {
                                        const isAdministered = schedule.administrationLog?.[time]?.administered;
                                        const [hours, minutes] = time.split(':').map(Number);
                                        const ampm = hours < 12 ? 'AM' : 'PM';
                                        const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
                                        const displayTime = `${displayHour}:${minutes.toString().padStart(2, '0')} ${ampm}`;
                                        const uniqueKey = `${schedule.id}-${time}-${idx}`;
                                        
                                        return (
                                          <div key={uniqueKey} className="text-center p-2 border rounded">
                                            <p className="text-sm font-medium mb-2">{displayTime}</p>
                                            {canEdit ? (
                                              <Checkbox
                                                id={uniqueKey}
                                                checked={isAdministered || false}
                                                onCheckedChange={() => handleMedicationAdministered(schedule.id, time)}
                                              />
                                            ) : (
                                              <div className={`h-5 w-5 mx-auto rounded ${isAdministered ? 'bg-green-500' : 'bg-gray-200'}`} />
                                            )}
                                            {isAdministered && (
                                              <p className="text-xs text-gray-600 mt-1">
                                                {schedule.administrationLog[time].nurse}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* IV Fluids Tab - Accessible to all including Attending Nurse */}
          <TabsContent value="ivfluids" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-lg">
                    <Droplet className="h-5 w-5 mr-2" />
                    IV Fluids
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {(canEdit || isAttendingNurse) && (
                  <div className="mb-6 p-4 border rounded-lg bg-gray-50 no-print">
                    <h4 className="font-semibold mb-4">Add IV Fluid Entry</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label>Date and Time</Label>
                        <Input
                          type="datetime-local"
                          value={newIVFluid.dateTime}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, dateTime: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>IV Fluid *</Label>
                        <Input
                          placeholder="IV Fluid type"
                          value={newIVFluid.ivFluid}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, ivFluid: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Volume (ml)</Label>
                        <Input
                          placeholder="Volume"
                          value={newIVFluid.volume}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, volume: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Infusion Rate (ml/hr)</Label>
                        <Input
                          placeholder="ml/hr"
                          value={newIVFluid.infusionRate}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, infusionRate: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Bottle Number</Label>
                        <Input
                          placeholder="Bottle #"
                          value={newIVFluid.bottleNumber}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, bottleNumber: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Nurse on Duty</Label>
                        <Input
                          placeholder="Nurse"
                          value={newIVFluid.nurse}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, nurse: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Prescriber Name</Label>
                        <Input
                          placeholder="Prescriber"
                          value={newIVFluid.prescriber}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, prescriber: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>Notes</Label>
                        <Input
                          placeholder="Notes"
                          value={newIVFluid.notes}
                          onChange={(e) => setNewIVFluid(prev => ({ ...prev, notes: e.target.value }))}
                        />
                      </div>
                    </div>
                    <Button onClick={handleAddIVFluid} className="w-full mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Add IV Fluid Entry
                    </Button>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold mb-4">IV Fluid Records</h4>
                  {ivFluidEntries.length === 0 ? (
                    <p className="text-center py-8 text-gray-500">No IV fluid entries yet</p>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-3">
                        {ivFluidEntries.map((entry) => (
                          <Card key={entry.id}>
                            <CardContent className="pt-4">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                <div>
                                  <span className="font-medium">Date/Time:</span>
                                  <p>{new Date(entry.dateTime).toLocaleString()}</p>
                                </div>
                                <div>
                                  <span className="font-medium">IV Fluid:</span>
                                  <p>{entry.ivFluid}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Volume:</span>
                                  <p>{entry.volume} ml</p>
                                </div>
                                <div>
                                  <span className="font-medium">Rate:</span>
                                  <p>{entry.infusionRate} ml/hr</p>
                                </div>
                                <div>
                                  <span className="font-medium">Bottle #:</span>
                                  <p>{entry.bottleNumber}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Nurse:</span>
                                  <p>{entry.nurse}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Prescriber:</span>
                                  <p>{entry.prescriber}</p>
                                </div>
                                {entry.notes && (
                                  <div className="col-span-2 md:col-span-4">
                                    <span className="font-medium">Notes:</span>
                                    <p>{entry.notes}</p>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* I/O Tab */}
          {canAccessTab('io') && (
            <TabsContent value="io" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <FileText className="h-5 w-5 mr-2" />
                      Intake & Output
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs value={inputTab} onValueChange={(v) => setInputTab(v as 'input' | 'output')}>
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="input">INPUT</TabsTrigger>
                      <TabsTrigger value="output">OUTPUT</TabsTrigger>
                    </TabsList>

                    <TabsContent value="input" className="mt-4">
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>DATE</TableHead>
                              <TableHead>TIME</TableHead>
                              <TableHead>ORAL INTAKE</TableHead>
                              <TableHead>IV FLUIDS</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell rowSpan={5}>
                                <Input 
                                  type="date" 
                                  value={intakeOutputData.inputDate || ''}
                                  onChange={(e) => handleIOChange('inputDate', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>6AM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_6am_oral || ''}
                                  onChange={(e) => handleIOChange('input_6am_oral', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_6am_iv || ''}
                                  onChange={(e) => handleIOChange('input_6am_iv', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>12PM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_12pm_oral || ''}
                                  onChange={(e) => handleIOChange('input_12pm_oral', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_12pm_iv || ''}
                                  onChange={(e) => handleIOChange('input_12pm_iv', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>6PM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_6pm_oral || ''}
                                  onChange={(e) => handleIOChange('input_6pm_oral', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_6pm_iv || ''}
                                  onChange={(e) => handleIOChange('input_6pm_iv', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>12AM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_12am_oral || ''}
                                  onChange={(e) => handleIOChange('input_12am_oral', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.input_12am_iv || ''}
                                  onChange={(e) => handleIOChange('input_12am_iv', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className="font-bold">TOTAL</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Total" 
                                  className="font-bold" 
                                  value={intakeOutputData.input_total_oral || ''}
                                  onChange={(e) => handleIOChange('input_total_oral', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Total" 
                                  className="font-bold" 
                                  value={intakeOutputData.input_total_iv || ''}
                                  onChange={(e) => handleIOChange('input_total_iv', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                      <Button onClick={handleSaveIntakeOutput} className="w-full mt-4">
                        Save Input Data
                      </Button>
                    </TabsContent>

                    <TabsContent value="output" className="mt-4">
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>DATE</TableHead>
                              <TableHead>TIME</TableHead>
                              <TableHead>URINE</TableHead>
                              <TableHead>CHARACTERISTIC</TableHead>
                              <TableHead>STOOL</TableHead>
                              <TableHead>CHARACTERISTIC</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell rowSpan={5}>
                                <Input 
                                  type="date" 
                                  value={intakeOutputData.outputDate || ''}
                                  onChange={(e) => handleIOChange('outputDate', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>6AM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.output_6am_urine || ''}
                                  onChange={(e) => handleIOChange('output_6am_urine', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Color, clarity" 
                                  value={intakeOutputData.output_6am_urine_char || ''}
                                  onChange={(e) => handleIOChange('output_6am_urine_char', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Amount" 
                                  value={intakeOutputData.output_6am_stool || ''}
                                  onChange={(e) => handleIOChange('output_6am_stool', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Consistency" 
                                  value={intakeOutputData.output_6am_stool_char || ''}
                                  onChange={(e) => handleIOChange('output_6am_stool_char', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>12PM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.output_12pm_urine || ''}
                                  onChange={(e) => handleIOChange('output_12pm_urine', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Color, clarity" 
                                  value={intakeOutputData.output_12pm_urine_char || ''}
                                  onChange={(e) => handleIOChange('output_12pm_urine_char', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Amount" 
                                  value={intakeOutputData.output_12pm_stool || ''}
                                  onChange={(e) => handleIOChange('output_12pm_stool', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Consistency" 
                                  value={intakeOutputData.output_12pm_stool_char || ''}
                                  onChange={(e) => handleIOChange('output_12pm_stool_char', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>6PM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.output_6pm_urine || ''}
                                  onChange={(e) => handleIOChange('output_6pm_urine', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Color, clarity" 
                                  value={intakeOutputData.output_6pm_urine_char || ''}
                                  onChange={(e) => handleIOChange('output_6pm_urine_char', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Amount" 
                                  value={intakeOutputData.output_6pm_stool || ''}
                                  onChange={(e) => handleIOChange('output_6pm_stool', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Consistency" 
                                  value={intakeOutputData.output_6pm_stool_char || ''}
                                  onChange={(e) => handleIOChange('output_6pm_stool_char', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>12AM</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="ml" 
                                  value={intakeOutputData.output_12am_urine || ''}
                                  onChange={(e) => handleIOChange('output_12am_urine', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Color, clarity" 
                                  value={intakeOutputData.output_12am_urine_char || ''}
                                  onChange={(e) => handleIOChange('output_12am_urine_char', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Amount" 
                                  value={intakeOutputData.output_12am_stool || ''}
                                  onChange={(e) => handleIOChange('output_12am_stool', e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Consistency" 
                                  value={intakeOutputData.output_12am_stool_char || ''}
                                  onChange={(e) => handleIOChange('output_12am_stool_char', e.target.value)}
                                />
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className="font-bold">TOTAL</TableCell>
                              <TableCell>
                                <Input 
                                  placeholder="Total" 
                                  className="font-bold" 
                                  value={intakeOutputData.output_total_urine || ''}
                                  onChange={(e) => handleIOChange('output_total_urine', e.target.value)}
                                />
                              </TableCell>
                              <TableCell colSpan={3}></TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                      <Button onClick={handleSaveIntakeOutput} className="w-full mt-4">
                        Save Output Data
                      </Button>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Diet Tab */}
          {canAccessTab('diet') && (
            <TabsContent value="diet" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <Activity className="h-5 w-5 mr-2" />
                      Diet & Nutritional Support
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="diet" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="diet">Diet</TabsTrigger>
                      <TabsTrigger value="parenteral">Parenteral Nutrition</TabsTrigger>
                      <TabsTrigger value="enteral">Enteral Nutrition</TabsTrigger>
                    </TabsList>

                    {/* Diet Tab */}
                    <TabsContent value="diet" className="mt-4">
                      <div className="space-y-3">
                        {['NPO', 'Diet As Tolerated (DAT)', 'Soft Diet', 'Full Liquid Diet', 'Clear Liquid Diet', 'Pureed Diet'].map((item) => (
                          <div key={item} className="flex items-center space-x-2">
                            <Checkbox
                              id={`diet-${item}`}
                              checked={dietData.diet.includes(item)}
                              onCheckedChange={(checked) => handleDietChange('diet', item, checked as boolean)}
                            />
                            <label htmlFor={`diet-${item}`} className="text-sm cursor-pointer">
                              {item}
                            </label>
                          </div>
                        ))}
                        <div>
                          <Label htmlFor="diet-other">Others:</Label>
                          <Input
                            id="diet-other"
                            value={dietData.dietOther}
                            onChange={(e) => handleDietOtherChange('dietOther', e.target.value)}
                            placeholder="Specify other diet..."
                          />
                        </div>
                      </div>
                    </TabsContent>

                    {/* Parenteral Nutrition Tab */}
                    <TabsContent value="parenteral" className="mt-4">
                      <div className="space-y-3">
                        {['Total Parenteral Nutrition', 'Lipid Emulsion', 'Amino Acid Infusion', 'Glucose Infusion', 'Electrolyte Additives', 'Multivitamin IV Preparation', 'Trace Elements Solution'].map((item) => (
                          <div key={item} className="flex items-center space-x-2">
                            <Checkbox
                              id={`parenteral-${item}`}
                              checked={dietData.parenteralNutrition.includes(item)}
                              onCheckedChange={(checked) => handleDietChange('parenteralNutrition', item, checked as boolean)}
                            />
                            <label htmlFor={`parenteral-${item}`} className="text-sm cursor-pointer">
                              {item}
                            </label>
                          </div>
                        ))}
                        <div>
                          <Label htmlFor="parenteral-other">Others:</Label>
                          <Input
                            id="parenteral-other"
                            value={dietData.parenteralOther}
                            onChange={(e) => handleDietOtherChange('parenteralOther', e.target.value)}
                            placeholder="Specify other..."
                          />
                        </div>
                      </div>
                    </TabsContent>

                    {/* Enteral Nutrition Tab */}
                    <TabsContent value="enteral" className="mt-4">
                      <div className="space-y-3">
                        {['Standard Enteral Feed Formula', 'High-Protein Formula', 'Diabetic Formula', 'Renal Formula', 'Fiber-Enriched Formula', 'Infant Formula'].map((item) => (
                          <div key={item} className="flex items-center space-x-2">
                            <Checkbox
                              id={`enteral-${item}`}
                              checked={dietData.enteralNutrition.includes(item)}
                              onCheckedChange={(checked) => handleDietChange('enteralNutrition', item, checked as boolean)}
                            />
                            <label htmlFor={`enteral-${item}`} className="text-sm cursor-pointer">
                              {item}
                            </label>
                          </div>
                        ))}
                        <div>
                          <Label htmlFor="enteral-other">Others:</Label>
                          <Input
                            id="enteral-other"
                            value={dietData.enteralOther}
                            onChange={(e) => handleDietOtherChange('enteralOther', e.target.value)}
                            placeholder="Specify other..."
                          />
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Physical Assessment Tab */}
          {canAccessTab('physical') && (
            <TabsContent value="physical" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Head to Toe Assessment</CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[700px]">
                    <div className="space-y-6 pr-4">
                      {/* Patient Info */}
                      <div className="grid grid-cols-4 gap-4 pb-4 border-b">
                        <div>
                          <label className="text-sm font-medium">Name</label>
                          <p className="text-sm">{patient.name}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Sex</label>
                          <p className="text-sm">{patient.sex}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Admit Date</label>
                          <p className="text-sm">{new Date(patient.admissionDate).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Room #</label>
                          <p className="text-sm">{getRoomNumber(patient.roomId)}</p>
                        </div>
                      </div>

                      {/* Level of Consciousness */}
                      <div>
                        <h4 className="font-semibold mb-3">Level of Consciousness</h4>
                        <div className="grid grid-cols-3 gap-2 ml-4">
                          {['Awake', 'Alert', 'Drowsy', 'Restless', 'Confused', 'Sedated'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`loc-${item.toLowerCase()}`}
                                checked={physicalAssessment.levelOfConsciousness === item}
                                onCheckedChange={(checked) => checked && handlePhysicalChange('levelOfConsciousness', item)}
                              />
                              <label htmlFor={`loc-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Orientation */}
                      <div>
                        <h4 className="font-semibold mb-3">Orientation</h4>
                        <div className="grid grid-cols-4 gap-2 ml-4">
                          {['Person', 'Place', 'Time', 'Situation'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`orient-${item.toLowerCase()}`}
                                checked={physicalAssessment[`orientation${item}`] === true}
                                onCheckedChange={(checked) => handlePhysicalChange(`orientation${item}`, checked)}
                              />
                              <label htmlFor={`orient-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Mental State */}
                      <div>
                        <h4 className="font-semibold mb-3">Mental State</h4>
                        <div className="grid grid-cols-3 gap-2 ml-4">
                          {['Calm', 'Cooperative', 'Uncooperative', 'Pleasant', 'Anxious', 'Angry', 'Restless', 'Withdrawn'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`mental-${item.toLowerCase()}`}
                                checked={physicalAssessment.mentalState === item}
                                onCheckedChange={(checked) => checked && handlePhysicalChange('mentalState', item)}
                              />
                              <label htmlFor={`mental-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Eyes - Conjunctiva */}
                      <div>
                        <h4 className="font-semibold mb-3">Eyes - Conjunctiva</h4>
                        <div className="grid grid-cols-4 gap-2 ml-4">
                          {['Pink', 'Moist', 'Pale'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`conj-${item.toLowerCase()}`}
                                checked={physicalAssessment.conjunctiva === item}
                                onCheckedChange={(checked) => checked && handlePhysicalChange('conjunctiva', item)}
                              />
                              <label htmlFor={`conj-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                          <div>
                            <label className="text-sm">Others:</label>
                            <Input 
                              className="w-24 h-8" 
                              value={physicalAssessment.conjunctivaOther || ''}
                              onChange={(e) => handlePhysicalChange('conjunctivaOther', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Pupils */}
                      <div>
                        <h4 className="font-semibold mb-3">Pupils</h4>
                        <div className="grid grid-cols-4 gap-2 ml-4">
                          {['Equal', 'Round', 'Accommodating', 'Reactive to light'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`pupil-${item.toLowerCase().replace(/ /g, '-')}`}
                                checked={physicalAssessment[`pupil${item.replace(/ /g, '')}`] === true}
                                onCheckedChange={(checked) => handlePhysicalChange(`pupil${item.replace(/ /g, '')}`, checked)}
                              />
                              <label htmlFor={`pupil-${item.toLowerCase().replace(/ /g, '-')}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Skin Temperature */}
                      <div>
                        <h4 className="font-semibold mb-3">Skin - Temperature</h4>
                        <div className="grid grid-cols-4 gap-2 ml-4">
                          {['Hot', 'Warm', 'Cool', 'Cold'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`skin-${item.toLowerCase()}`}
                                checked={physicalAssessment.skinTemperature === item}
                                onCheckedChange={(checked) => checked && handlePhysicalChange('skinTemperature', item)}
                              />
                              <label htmlFor={`skin-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Skin Moisture */}
                      <div>
                        <h4 className="font-semibold mb-3">Skin - Moisture</h4>
                        <div className="grid grid-cols-3 gap-2 ml-4">
                          {['Clammy', 'Moist', 'Dry'].map((item) => (
                            <div key={item} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`moisture-${item.toLowerCase()}`}
                                checked={physicalAssessment.skinMoisture === item}
                                onCheckedChange={(checked) => checked && handlePhysicalChange('skinMoisture', item)}
                              />
                              <label htmlFor={`moisture-${item.toLowerCase()}`} className="text-sm cursor-pointer">{item}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Additional fields with text inputs */}
                      <div className="space-y-3">
                        <div>
                          <Label>Skin Color</Label>
                          <Input 
                            value={physicalAssessment.skinColor || ''}
                            onChange={(e) => handlePhysicalChange('skinColor', e.target.value)}
                            placeholder="Enter skin color..."
                          />
                        </div>
                        <div>
                          <Label>Pressure Ulcer</Label>
                          <Input 
                            value={physicalAssessment.pressureUlcer || ''}
                            onChange={(e) => handlePhysicalChange('pressureUlcer', e.target.value)}
                            placeholder="Enter pressure ulcer details..."
                          />
                        </div>
                        <div>
                          <Label>Wound</Label>
                          <Input 
                            value={physicalAssessment.wound || ''}
                            onChange={(e) => handlePhysicalChange('wound', e.target.value)}
                            placeholder="Enter wound details..."
                          />
                        </div>
                        <div>
                          <Label>Additional Notes</Label>
                          <Textarea 
                            value={physicalAssessment.additionalNotes || ''}
                            onChange={(e) => handlePhysicalChange('additionalNotes', e.target.value)}
                            placeholder="Enter any additional assessment notes..."
                            rows={4}
                          />
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                  <div className="mt-4">
                    <Button onClick={handleSavePhysicalAssessment} className="w-full">
                      Save Physical Assessment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Laboratory Tab */}
          {canAccessTab('laboratory') && (
            <TabsContent value="laboratory" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <FlaskConical className="h-5 w-5 mr-2" />
                      Labs & Imaging
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs value={labsTab} onValueChange={(v) => setLabsTab(v as any)}>
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="orders">Lab Orders</TabsTrigger>
                      <TabsTrigger value="results">Lab Results</TabsTrigger>
                      <TabsTrigger value="imaging-request">Imaging Request</TabsTrigger>
                      <TabsTrigger value="imaging-results">Imaging Results</TabsTrigger>
                    </TabsList>

                    {/* Lab Orders Tab */}
                    <TabsContent value="orders" className="mt-4">
                      {canEdit && (
                        <div className="mb-6">
                          <h3 className="font-semibold mb-4">Order Laboratory Tests</h3>
                          <ScrollArea className="h-[400px] border rounded-lg p-4">
                            {LAB_TESTS.map((category) => (
                              <div key={category.category} className="mb-6">
                                <h4 className="font-semibold text-sm mb-3 text-blue-600">{category.category}</h4>
                                <div className="space-y-2 ml-4">
                                  {category.tests.map((test) => (
                                    <div key={test} className="flex items-center space-x-2">
                                      <Checkbox
                                        id={test}
                                        checked={selectedTests[test] || false}
                                        onCheckedChange={(checked) => {
                                          setSelectedTests(prev => ({
                                            ...prev,
                                            [test]: checked as boolean
                                          }));
                                        }}
                                      />
                                      <label htmlFor={test} className="text-sm cursor-pointer">
                                        {test}
                                      </label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </ScrollArea>
                          <Button onClick={handleLabOrderSubmit} className="mt-4 w-full">
                            Submit Lab Order
                          </Button>
                        </div>
                      )}

                      <div>
                        <h3 className="font-semibold mb-4">Previous Lab Orders</h3>
                        {labOrders.length === 0 ? (
                          <p className="text-center py-8 text-gray-500">No lab orders yet</p>
                        ) : (
                          <div className="space-y-4">
                            {labOrders.map((order) => (
                              <Card key={order.id}>
                                <CardContent className="pt-4">
                                  <div className="flex justify-between items-start mb-2">
                                    <div>
                                      <p className="font-semibold">Ordered by: {order.orderedBy}</p>
                                      <p className="text-sm text-gray-600">
                                        {new Date(order.orderedDate).toLocaleString()}
                                      </p>
                                    </div>
                                    <Badge>{order.completedDate ? 'Completed' : 'Pending'}</Badge>
                                  </div>
                                  <div className="mt-3">
                                    <p className="text-sm font-medium mb-2">Tests Ordered:</p>
                                    <ul className="text-sm space-y-1 ml-4">
                                      {Object.entries(order.tests).filter(([_, checked]) => checked).map(([test]) => (
                                        <li key={test} className="list-disc">{test}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  {isMedTech && !order.completedDate && (
                                    <Button 
                                      onClick={() => {
                                        const updated = labOrders.map(o => 
                                          o.id === order.id ? { ...o, completedDate: new Date().toISOString() } : o
                                        );
                                        setLabOrders(updated);
                                        savePatientData('labs', updated);
                                      }}
                                      className="mt-3 w-full"
                                      variant="outline"
                                    >
                                      Mark as Completed
                                    </Button>
                                  )}
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    {/* Lab Results Tab */}
                    <TabsContent value="results" className="mt-4">
                      <div>
                        <h3 className="font-semibold mb-4">Laboratory Results</h3>
                        {labResults.length === 0 ? (
                          <p className="text-center py-8 text-gray-500">No lab results yet</p>
                        ) : (
                          <ScrollArea className="h-[500px]">
                            <div className="space-y-4">
                              {labResults.map((result) => (
                                <Card key={result.id} className={result.status === 'Critical' ? 'border-red-500' : result.status === 'Abnormal' ? 'border-yellow-500' : ''}>
                                  <CardContent className="pt-4">
                                    <div className="flex justify-between items-start mb-2">
                                      <div>
                                        <p className="font-semibold">{result.testName}</p>
                                        <p className="text-sm text-gray-600">
                                          Uploaded by: {result.uploadedBy}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                          {new Date(result.datePosted).toLocaleString()}
                                        </p>
                                      </div>
                                      <Badge variant={result.status === 'Critical' ? 'destructive' : result.status === 'Abnormal' ? 'secondary' : 'default'}>
                                        {result.status}
                                      </Badge>
                                    </div>
                                    <div className="mt-3 space-y-2">
                                      <div>
                                        <span className="text-sm font-medium">Result: </span>
                                        <span className="text-sm">{result.result}</span>
                                      </div>
                                      {result.normalRange && (
                                        <div>
                                          <span className="text-sm font-medium">Normal Range: </span>
                                          <span className="text-sm text-gray-600">{result.normalRange}</span>
                                        </div>
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    </TabsContent>

                    {/* Imaging Request Tab */}
                    <TabsContent value="imaging-request" className="mt-4">
                      {canEdit && (
                        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
                          <h3 className="font-semibold mb-4">Request Imaging Studies</h3>
                          
                          <div className="space-y-4">
                            <div>
                              <Label>Select Imaging Type</Label>
                              <div className="grid grid-cols-2 gap-3 mt-2">
                                {['MRI', 'CT Scan', 'X-Ray', 'Ultrasound', 'Others'].map((type) => (
                                  <div key={type} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`imaging-${type}`}
                                      checked={selectedImagingType === type}
                                      onCheckedChange={(checked) => {
                                        if (checked) {
                                          setSelectedImagingType(type as any);
                                          setSelectedImagingSubTypes([]);
                                          setCustomImagingType('');
                                        } else {
                                          setSelectedImagingType('');
                                          setSelectedImagingSubTypes([]);
                                          setCustomImagingType('');
                                        }
                                      }}
                                    />
                                    <label htmlFor={`imaging-${type}`} className="text-sm font-medium cursor-pointer">
                                      {type}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {selectedImagingType === 'Others' && (
                              <div>
                                <Label>Specify Imaging Type *</Label>
                                <Input
                                  value={customImagingType}
                                  onChange={(e) => setCustomImagingType(e.target.value)}
                                  placeholder="Enter imaging type (e.g., PET Scan, Mammography)"
                                />
                              </div>
                            )}

                            {selectedImagingType && selectedImagingType !== 'Others' && (
                              <div>
                                <Label>Select Specific Area/Type</Label>
                                <div className="grid grid-cols-2 gap-3 mt-2 ml-4">
                                  {getImagingSubOptions(selectedImagingType).map((subType) => (
                                    <div key={subType} className="flex items-center space-x-2">
                                      <Checkbox
                                        id={`sub-${subType}`}
                                        checked={selectedImagingSubTypes.includes(subType)}
                                        onCheckedChange={(checked) => {
                                          if (checked) {
                                            setSelectedImagingSubTypes([...selectedImagingSubTypes, subType]);
                                          } else {
                                            setSelectedImagingSubTypes(selectedImagingSubTypes.filter(s => s !== subType));
                                          }
                                        }}
                                      />
                                      <label htmlFor={`sub-${subType}`} className="text-sm cursor-pointer">
                                        {subType}
                                      </label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedImagingType === 'Others' && customImagingType && (
                              <div>
                                <Label>Specify Area/Details</Label>
                                <div className="flex items-center space-x-2 mt-2">
                                  <Input
                                    value={selectedImagingSubTypes[0] || ''}
                                    onChange={(e) => setSelectedImagingSubTypes([e.target.value])}
                                    placeholder="Enter specific area or details"
                                  />
                                </div>
                              </div>
                            )}

                            <Button 
                              onClick={handleImagingRequestSubmit} 
                              className="w-full"
                              disabled={
                                !selectedImagingType || 
                                (selectedImagingType === 'Others' && (!customImagingType || selectedImagingSubTypes.length === 0)) ||
                                (selectedImagingType !== 'Others' && selectedImagingSubTypes.length === 0)
                              }
                            >
                              Submit Imaging Request
                            </Button>
                          </div>
                        </div>
                      )}

                      <div>
                        <h3 className="font-semibold mb-4">Imaging Requests</h3>
                        {imagingRequests.length === 0 ? (
                          <p className="text-center py-8 text-gray-500">No imaging requests yet</p>
                        ) : (
                          <ScrollArea className="h-[400px]">
                            <div className="space-y-4">
                              {imagingRequests.map((request) => (
                                <Card key={request.id}>
                                  <CardContent className="pt-4">
                                    <div className="flex justify-between items-start mb-2">
                                      <div>
                                        <p className="font-semibold">{request.imagingType} - {request.subType}</p>
                                        <p className="text-sm text-gray-600">
                                          Requested by: {request.requestedBy}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                          {new Date(request.requestedDate).toLocaleString()}
                                        </p>
                                      </div>
                                      <Badge variant={request.status === 'Completed' ? 'default' : 'secondary'}>
                                        {request.status}
                                      </Badge>
                                    </div>

                                    {isMedTech && request.status === 'Pending' && (
                                      <div className="mt-4 p-3 border rounded-lg bg-blue-50">
                                        <h4 className="font-semibold text-sm mb-3">Upload Result</h4>
                                        <div className="space-y-3">
                                          <div>
                                            <Label>Radiologist Name *</Label>
                                            <Input
                                              value={imagingResultData.radiologistName}
                                              onChange={(e) => setImagingResultData(prev => ({ ...prev, radiologistName: e.target.value }))}
                                              placeholder="Dr. Name"
                                            />
                                          </div>
                                          <div>
                                            <Label>Interpretation *</Label>
                                            <Textarea
                                              value={imagingResultData.interpretation}
                                              onChange={(e) => setImagingResultData(prev => ({ ...prev, interpretation: e.target.value }))}
                                              placeholder="Enter radiologist interpretation..."
                                              rows={3}
                                            />
                                          </div>
                                          <div>
                                            <Label>Feedback/Comments</Label>
                                            <Textarea
                                              value={imagingResultData.feedback}
                                              onChange={(e) => setImagingResultData(prev => ({ ...prev, feedback: e.target.value }))}
                                              placeholder="Additional feedback..."
                                              rows={2}
                                            />
                                          </div>
                                          <div>
                                            <Label>Upload Image/File</Label>
                                            <Input
                                              type="file"
                                              accept="image/*,.pdf"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  setImagingResultData(prev => ({ ...prev, imageFile: file }));
                                                }
                                              }}
                                            />
                                          </div>
                                          <Button 
                                            onClick={() => handleImagingResultUpload(request.id)}
                                            className="w-full"
                                          >
                                            Upload Result
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    </TabsContent>

                    {/* Imaging Results Tab */}
                    <TabsContent value="imaging-results" className="mt-4">
                      <div>
                        <h3 className="font-semibold mb-4">Imaging Results</h3>
                        {imagingRequests.filter(r => r.status === 'Completed').length === 0 ? (
                          <p className="text-center py-8 text-gray-500">No imaging results yet</p>
                        ) : (
                          <ScrollArea className="h-[500px]">
                            <div className="space-y-4">
                              {imagingRequests.filter(r => r.status === 'Completed').map((request) => (
                                <Card key={request.id}>
                                  <CardContent className="pt-4">
                                    <div className="mb-3">
                                      <p className="font-semibold text-lg">{request.imagingType} - {request.subType}</p>
                                      <p className="text-sm text-gray-600">
                                        Requested by: {request.requestedBy}
                                      </p>
                                    </div>

                                    {request.result && (
                                      <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                          <div>
                                            <span className="font-medium">Radiologist:</span>
                                            <p>{request.result.radiologistName}</p>
                                          </div>
                                          <div>
                                            <span className="font-medium">Uploaded by:</span>
                                            <p>{request.result.uploadedBy}</p>
                                          </div>
                                          <div className="col-span-2">
                                            <span className="font-medium">Date Posted:</span>
                                            <p>{new Date(request.result.datePosted).toLocaleString()}</p>
                                          </div>
                                        </div>

                                        {request.result.imageUrl && (
                                          <div>
                                            <Label className="font-medium">Image:</Label>
                                            <img 
                                              src={request.result.imageUrl} 
                                              alt="Imaging result" 
                                              className="mt-2 max-w-full h-auto rounded border"
                                            />
                                          </div>
                                        )}

                                        <div>
                                          <Label className="font-medium">Interpretation:</Label>
                                          <div className="mt-1 p-3 bg-white rounded border">
                                            <p className="text-sm whitespace-pre-wrap">{request.result.interpretation}</p>
                                          </div>
                                        </div>

                                        {request.result.feedback && (
                                          <div>
                                            <Label className="font-medium">Feedback:</Label>
                                            <div className="mt-1 p-3 bg-white rounded border">
                                              <p className="text-sm whitespace-pre-wrap">{request.result.feedback}</p>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Functional Assessment Tab */}
          {canAccessTab('functional') && (
            <TabsContent value="functional" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Functional Assessment</CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-semibold mb-3">Feeding</h4>
                        <div className="space-y-2 ml-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="feeding-independent"
                              checked={functionalAssessment.feeding === 'independent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('feeding', 'independent');
                              }}
                            />
                            <label htmlFor="feeding-independent" className="text-sm cursor-pointer">Independent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="feeding-setup"
                              checked={functionalAssessment.feeding === 'setup'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('feeding', 'setup');
                              }}
                            />
                            <label htmlFor="feeding-setup" className="text-sm cursor-pointer">Needs setup/assistance</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="feeding-dependent"
                              checked={functionalAssessment.feeding === 'dependent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('feeding', 'dependent');
                              }}
                            />
                            <label htmlFor="feeding-dependent" className="text-sm cursor-pointer">Dependent</label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-3">Bathing</h4>
                        <div className="space-y-2 ml-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="bathing-independent"
                              checked={functionalAssessment.bathing === 'independent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('bathing', 'independent');
                              }}
                            />
                            <label htmlFor="bathing-independent" className="text-sm cursor-pointer">Independent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="bathing-minimal"
                              checked={functionalAssessment.bathing === 'minimal'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('bathing', 'minimal');
                              }}
                            />
                            <label htmlFor="bathing-minimal" className="text-sm cursor-pointer">Minimal assistance</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="bathing-moderate"
                              checked={functionalAssessment.bathing === 'moderate'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('bathing', 'moderate');
                              }}
                            />
                            <label htmlFor="bathing-moderate" className="text-sm cursor-pointer">Moderate assistance</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="bathing-total"
                              checked={functionalAssessment.bathing === 'total'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('bathing', 'total');
                              }}
                            />
                            <label htmlFor="bathing-total" className="text-sm cursor-pointer">Total care</label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-3">Dressing</h4>
                        <div className="space-y-2 ml-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="dressing-independent"
                              checked={functionalAssessment.dressing === 'independent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('dressing', 'independent');
                              }}
                            />
                            <label htmlFor="dressing-independent" className="text-sm cursor-pointer">Independent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="dressing-upper"
                              checked={functionalAssessment.dressing === 'upper'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('dressing', 'upper');
                              }}
                            />
                            <label htmlFor="dressing-upper" className="text-sm cursor-pointer">Needs assistance (Upper body)</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="dressing-lower"
                              checked={functionalAssessment.dressing === 'lower'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('dressing', 'lower');
                              }}
                            />
                            <label htmlFor="dressing-lower" className="text-sm cursor-pointer">Needs assistance (Lower body)</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="dressing-dependent"
                              checked={functionalAssessment.dressing === 'dependent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('dressing', 'dependent');
                              }}
                            />
                            <label htmlFor="dressing-dependent" className="text-sm cursor-pointer">Dependent</label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-3">Grooming (Oral care, hair, hygiene)</h4>
                        <div className="space-y-2 ml-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="grooming-independent"
                              checked={functionalAssessment.grooming === 'independent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('grooming', 'independent');
                              }}
                            />
                            <label htmlFor="grooming-independent" className="text-sm cursor-pointer">Independent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="grooming-assistance"
                              checked={functionalAssessment.grooming === 'assistance'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('grooming', 'assistance');
                              }}
                            />
                            <label htmlFor="grooming-assistance" className="text-sm cursor-pointer">Needs assistance</label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-3">Toileting</h4>
                        <div className="space-y-2 ml-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="toileting-independent"
                              checked={functionalAssessment.toileting === 'independent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('toileting', 'independent');
                              }}
                            />
                            <label htmlFor="toileting-independent" className="text-sm cursor-pointer">Independent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="toileting-assistance"
                              checked={functionalAssessment.toileting === 'assistance'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('toileting', 'assistance');
                              }}
                            />
                            <label htmlFor="toileting-assistance" className="text-sm cursor-pointer">Needs assistance</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="toileting-incontinent"
                              checked={functionalAssessment.toileting === 'incontinent'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('toileting', 'incontinent');
                              }}
                            />
                            <label htmlFor="toileting-incontinent" className="text-sm cursor-pointer">Incontinent</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="toileting-catheter"
                              checked={functionalAssessment.toileting === 'catheter'}
                              onCheckedChange={(checked) => {
                                if (checked) handleFunctionalChange('toileting', 'catheter');
                              }}
                            />
                            <label htmlFor="toileting-catheter" className="text-sm cursor-pointer">Catheter/ostomy care</label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                  <div className="mt-4">
                    <Button onClick={handleSaveFunctionalAssessment} className="w-full">
                      Save Functional Assessment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Notes Tab */}
          {canAccessTab('notes') && (
            <TabsContent value="notes" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center text-lg">
                      <MessageSquare className="h-5 w-5 mr-2" />
                      Clinical Notes
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
                      <Printer className="h-4 w-4 mr-2" />
                      Print
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs value={notesTab} onValueChange={(v) => setNotesTab(v as 'doctor' | 'nurse')}>
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="doctor">Doctor's Progress Notes</TabsTrigger>
                      <TabsTrigger value="nurse">Nurse's Notes</TabsTrigger>
                    </TabsList>

                    <TabsContent value="doctor" className="mt-4">
                      <div className="space-y-4">
                        <ScrollArea className="h-[400px] border rounded-lg p-4">
                          {doctorNotes.length === 0 ? (
                            <p className="text-center py-8 text-gray-500">No progress notes yet</p>
                          ) : (
                            <div className="space-y-4">
                              {doctorNotes.map((note) => (
                                <div key={note.id} className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                  <div className="flex justify-between items-start mb-2">
                                    <p className="font-semibold text-sm">{note.author}</p>
                                    <p className="text-xs text-gray-600">
                                      {new Date(note.timestamp).toLocaleString()}
                                    </p>
                                  </div>
                                  <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </ScrollArea>
                        {isDoctor && (
                          <div className="space-y-2">
                            <Label>Add Progress Note</Label>
                            <Textarea
                              value={newDoctorNote}
                              onChange={(e) => setNewDoctorNote(e.target.value)}
                              placeholder="Enter progress note..."
                              rows={4}
                            />
                            <Button onClick={handleAddDoctorNote} className="w-full">
                              Add Note
                            </Button>
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="nurse" className="mt-4">
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-semibold mb-3">Current Shift Notes</h3>
                          <ScrollArea className="h-[300px] border rounded-lg p-4">
                            {nurseNotes.length === 0 ? (
                              <p className="text-center py-8 text-gray-500">No nurse notes yet</p>
                            ) : (
                              <div className="space-y-4">
                                {nurseNotes.map((note) => (
                                  <div key={note.id} className="bg-green-50 p-4 rounded-lg border border-green-200">
                                    <div className="flex justify-between items-start mb-2">
                                      <p className="font-semibold text-sm">{note.author}</p>
                                      <p className="text-xs text-gray-600">
                                        {new Date(note.timestamp).toLocaleString()}
                                      </p>
                                    </div>
                                    <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </ScrollArea>
                          {(user?.role === 'Nurse' || user?.role === 'Head Nurse') && (
                            <div className="space-y-2 mt-4">
                              <Label>Add Nurse Note</Label>
                              <Textarea
                                value={newNurseNote}
                                onChange={(e) => setNewNurseNote(e.target.value)}
                                placeholder="Enter nurse note..."
                                rows={3}
                              />
                              <Button onClick={handleAddNurseNote} className="w-full">
                                Add Note
                              </Button>
                            </div>
                          )}
                        </div>

                        <div>
                          <h3 className="font-semibold mb-3">Pending Notes for Next Shift</h3>
                          <ScrollArea className="h-[200px] border rounded-lg p-4">
                            {pendingNotes.length === 0 ? (
                              <p className="text-center py-8 text-gray-500">No pending notes</p>
                            ) : (
                              <div className="space-y-4">
                                {pendingNotes.map((note) => (
                                  <div key={note.id} className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                                    <div className="flex justify-between items-start mb-2">
                                      <p className="font-semibold text-sm">{note.author}</p>
                                      <p className="text-xs text-gray-600">
                                        {new Date(note.timestamp).toLocaleString()}
                                      </p>
                                    </div>
                                    <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </ScrollArea>
                          {(user?.role === 'Nurse' || user?.role === 'Head Nurse') && (
                            <div className="space-y-2 mt-4">
                              <Label>Add Note for Next Shift</Label>
                              <Textarea
                                value={newPendingNote}
                                onChange={(e) => setNewPendingNote(e.target.value)}
                                placeholder="Enter handoff note for next shift..."
                                rows={3}
                              />
                              <Button onClick={handleAddPendingNote} className="w-full" variant="outline">
                                Add Pending Note
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}