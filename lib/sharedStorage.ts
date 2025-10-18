import { DepartmentPassword, Room, User, Patient, Message, Admission } from '@/types';

// IMPORTANT: This is a LOCAL storage implementation with cross-tab sync
// To enable TRUE sharing across all users with the link, you need to:
// 1. Set up a backend (Firebase, Supabase, or custom API)
// 2. Replace the localStorage calls with API calls
// 3. Add real-time subscriptions for live updates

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

// Initialize department-specific rooms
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

  const rooms: Room[] = [];
  
  departments.forEach(department => {
    // Special room setup for Operating/Delivery Room
    if (department === 'Operating/Delivery Room') {
      rooms.push(
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-101`, number: 101, name: 'ROOM 101 - MAJOR PROCEDURE', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-102`, number: 102, name: 'ROOM 102 - MAJOR PROCEDURE', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-103`, number: 103, name: 'ROOM 103A - MINOR PROCEDURE', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-104`, number: 104, name: 'ROOM 103B - MINOR PROCEDURE', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-105`, number: 105, name: 'ROOM 104 - CS DELIVERY ROOM', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-106`, number: 106, name: 'ROOM 105 - NORMAL DELIVERY', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-107`, number: 107, name: 'ROOM 106A - RECOVERY ROOM', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-108`, number: 108, name: 'ROOM 106B - RECOVERY ROOM', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-109`, number: 109, name: 'Room 109', status: 'Available' as const, department: department as any },
        { id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-110`, number: 110, name: 'Room 110', status: 'Available' as const, department: department as any }
      );
    } else {
      // Standard 10 rooms for all other departments
      for (let i = 0; i < 10; i++) {
        const roomNumber = 101 + i;
        rooms.push({
          id: `room-${department.replace(/\s+/g, '-').toLowerCase()}-${roomNumber}`,
          number: roomNumber,
          name: `Room ${roomNumber}`,
          status: 'Available' as const,
          department: department as any,
        });
      }
    }
  });

  return rooms;
};

// Storage keys - using a shared prefix for all users
const STORAGE_KEYS = {
  USERS: 'ehr_shared_users',
  ROOMS: 'ehr_shared_rooms',
  PATIENTS: 'ehr_shared_patients',
  MESSAGES: 'ehr_shared_messages',
  ADMISSIONS: 'ehr_shared_admissions',
  CURRENT_USER: 'ehr_current_user', // This stays per-browser
};

// BroadcastChannel for cross-tab communication
const channel = new BroadcastChannel('ehr_sync_channel');

// Event listeners for storage changes
type StorageListener = () => void;
const listeners: StorageListener[] = [];

export const addStorageListener = (listener: StorageListener) => {
  listeners.push(listener);
};

export const removeStorageListener = (listener: StorageListener) => {
  const index = listeners.indexOf(listener);
  if (index > -1) {
    listeners.splice(index, 1);
  }
};

// Notify all listeners of changes
const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

// Listen for changes from other tabs
channel.onmessage = (event) => {
  if (event.data === 'storage_updated') {
    notifyListeners();
  }
};

// Broadcast changes to other tabs
const broadcastChange = () => {
  channel.postMessage('storage_updated');
  notifyListeners();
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
  broadcastChange();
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

// Room operations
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
    broadcastChange();
  }
};

// Patient operations
export const getPatients = (): Patient[] => {
  const data = localStorage.getItem(STORAGE_KEYS.PATIENTS);
  return data ? JSON.parse(data) : [];
};

export const getPatientsByDepartment = (department: Department): Patient[] => {
  const patients = getPatients();
  return patients.filter(p => p.department === department && !p.archived);
};

export const getArchivedPatientsByDepartment = (department: Department): Patient[] => {
  const patients = getPatients();
  return patients.filter(p => p.department === department && p.archived);
};

export const savePatient = (patient: Patient) => {
  const patients = getPatients();
  patients.push(patient);
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
  broadcastChange();
};

export const updatePatient = (patient: Patient) => {
  const patients = getPatients();
  const index = patients.findIndex(p => p.id === patient.id);
  if (index !== -1) {
    patients[index] = patient;
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
    broadcastChange();
  }
};

export const getPatientById = (id: string): Patient | undefined => {
  return getPatients().find(p => p.id === id);
};

export const removePatient = (id: string) => {
  const patients = getPatients();
  const filteredPatients = patients.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(filteredPatients));
  broadcastChange();
};

// Calculate BMI
export const calculateBMI = (weight: number, height: number): number => {
  const heightInMeters = height / 100;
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
  broadcastChange();
};

// Admission operations
export const getAdmissions = (): Admission[] => {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
};

export const saveAdmission = (admission: Admission) => {
  const admissions = getAdmissions();
  admissions.push(admission);
  localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(admissions));
  broadcastChange();
};

export const updateAdmission = (admission: Admission) => {
  const admissions = getAdmissions();
  const index = admissions.findIndex(a => a.id === admission.id);
  if (index !== -1) {
    admissions[index] = admission;
    localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(admissions));
    broadcastChange();
  }
};