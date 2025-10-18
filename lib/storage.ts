import { DepartmentPassword, Room, User, Patient, Message, Admission } from '@/types';

const DEPARTMENT_PASSCODES: DepartmentPassword[] = [
  { department: 'General Ward A', passcode: 'GWA1234' },
  { department: 'General Ward B', passcode: 'WB2345' },
  { department: 'ER', passcode: 'EMD3456' },
  { department: 'Operating/Delivery Room', passcode: 'ODR4567' },
  { department: 'Medical-Surgical Ward', passcode: 'MSW1234' },
  { department: 'ICU', passcode: 'ICU1234' },
  { department: 'Internal Medicine Ward', passcode: 'INW1234' },
  { department: 'OB-Pedia Ward', passcode: 'OPD1234' },
  { department: 'Oncology Ward', passcode: 'OW1234' },
  { department: 'Hemodialysis Unit', passcode: 'HU1234' },
  { department: 'NICU', passcode: 'NICU1234' },
];

// Initialize department-specific rooms (each department has rooms 101-110)
const initializeRooms = (): Room[] => {
  const departments = [
    'General Ward A',
    'General Ward B',
    'ER',
    'Operating/Delivery Room',
    'Medical-Surgical Ward',
    'ICU',
    'Internal Medicine Ward',
    'OB-Pedia Ward',
    'Oncology Ward',
    'Hemodialysis Unit',
    'NICU',
  ];

  // Special room names for Operating/Delivery Room
  const orRoomNames: { [key: number]: string } = {
    101: 'Major Procedure Room',
    102: 'Major Procedure Room',
    103: 'Minor Procedure Room A',
    104: 'Minor Procedure Room B',
    105: 'CS Delivery Room',
    106: 'Normal Delivery Room',
    107: 'Recovery Room A',
    108: 'Recovery Room B',
    109: 'Room 109',
    110: 'Room 110',
  };

  const rooms: Room[] = [];
  
  departments.forEach(department => {
    for (let i = 0; i < 10; i++) {
      const roomNumber = 101 + i;
      rooms.push({
        id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-${roomNumber}`,
        number: roomNumber,
        name: department === 'Operating/Delivery Room' 
          ? orRoomNames[roomNumber] 
          : `Room ${roomNumber}`,
        status: 'Available' as const,
        department: department as any,
      });
    }
  });

  return rooms;
};

// Storage keys
const STORAGE_KEYS = {
  USERS: 'ehr_users',
  ROOMS: 'ehr_rooms',
  PATIENTS: 'ehr_patients',
  MESSAGES: 'ehr_messages',
  ADMISSIONS: 'ehr_admissions',
  CURRENT_USER: 'ehr_current_user',
};

// Initialize storage with default data
export const initializeStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.ROOMS)) {
    localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(initializeRooms()));
  }
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.PATIENTS)) {
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.MESSAGES)) {
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ADMISSIONS)) {
    localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify([]));
  }
};

// User operations
export const getUsers = (): User[] => {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
};

export const saveUser = (user: User) => {
  const users = getUsers();
  users.push(user);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
};

export const getCurrentUser = (): User | null => {
  const userStr = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  return userStr ? JSON.parse(userStr) : null;
};

export const setCurrentUser = (user: User | null) => {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
};

// Department passcode verification
export const verifyDepartmentPasscode = (department: string, passcode: string): boolean => {
  const dept = DEPARTMENT_PASSCODES.find(d => d.department === department);
  return dept ? dept.passcode === passcode : false;
};

export const getDepartmentPasscodes = (): DepartmentPassword[] => {
  return DEPARTMENT_PASSCODES;
};

// Room operations - filter by department
export const getRooms = (department?: string): Room[] => {
  const rooms = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROOMS) || '[]');
  return department ? rooms.filter((r: Room) => r.department === department) : rooms;
};

export const updateRoom = (room: Room) => {
  const rooms = getRooms();
  const index = rooms.findIndex(r => r.id === room.id);
  if (index !== -1) {
    rooms[index] = room;
    localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(rooms));
  }
};

// Patient operations
export const getPatients = (): Patient[] => {
  const data = localStorage.getItem(STORAGE_KEYS.PATIENTS);
  return data ? JSON.parse(data) : [];
};

// Get patients filtered by department
export const getPatientsByDepartment = (department: Department): Patient[] => {
  const patients = getPatients();
  return patients.filter(p => p.department === department && !p.archived);
};

// Get archived patients by department
export const getArchivedPatientsByDepartment = (department: Department): Patient[] => {
  const patients = getPatients();
  return patients.filter(p => p.department === department && p.archived);
};

export const savePatient = (patient: Patient) => {
  const patients = getPatients();
  patients.push(patient);
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
};

export const updatePatient = (patient: Patient) => {
  const patients = getPatients();
  const index = patients.findIndex(p => p.id === patient.id);
  if (index !== -1) {
    patients[index] = patient;
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
  }
};

export const getPatientById = (id: string): Patient | undefined => {
  return getPatients().find(p => p.id === id);
};

export const removePatient = (id: string) => {
  const patients = getPatients();
  const filteredPatients = patients.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(filteredPatients));
};

// Calculate BMI - Fixed formula for babies
export const calculateBMI = (weight: number, height: number): number => {
  // Convert height from cm to meters
  const heightInMeters = height / 100;
  // BMI = weight(kg) / (height(m))^2
  const bmi = weight / (heightInMeters * heightInMeters);
  return parseFloat(bmi.toFixed(1));
};

// Message operations
export const getMessages = (department?: string): Message[] => {
  const messages = JSON.parse(localStorage.getItem(STORAGE_KEYS.MESSAGES) || '[]');
  return department ? messages.filter((m: Message) => m.department === department) : messages;
};

export const saveMessage = (message: Message) => {
  const messages = getMessages();
  messages.push(message);
  localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
};

// Admission operations
export const getAdmissions = (): Admission[] => {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
};

export const saveAdmission = (admission: Admission) => {
  const admissions = getAdmissions();
  admissions.push(admission);
  localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(admissions));
};

export const updateAdmission = (admission: Admission) => {
  const admissions = getAdmissions();
  const index = admissions.findIndex(a => a.id === admission.id);
  if (index !== -1) {
    admissions[index] = admission;
    localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(admissions));
  }
};

// Re-export everything from sharedStorage for backward compatibility
export * from './sharedStorage';