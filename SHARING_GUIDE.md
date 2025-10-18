# EHR System - Data Sharing

## Current Implementation: Cross-Tab Sync ✅

The system currently supports **real-time data sharing across browser tabs** on the same device using:
- **BroadcastChannel API** for instant cross-tab communication
- **Shared localStorage** with the prefix `ehr_shared_*`

### What Works Now:
- ✅ Multiple tabs open on the same browser will see updates instantly
- ✅ Patient registrations, room updates, and messages sync across tabs
- ✅ All users on the same device share the same data

### Limitations:
- ❌ Data is NOT shared between different devices/browsers
- ❌ Data is stored locally and will be lost if browser cache is cleared
- ❌ No cloud backup or persistence

---

## Upgrading to True Multi-User Sharing 🌐

To enable **true sharing across all users with the link** (different devices, browsers, locations), you need to connect a backend database.

### Option 1: Connect Supabase (Recommended) ⚡

Supabase provides real-time database with authentication built-in.

1. **Click the Supabase logo** in the left sidebar of Tempo
2. **Create a new project** or connect existing one
3. **Update the storage functions** in `src/lib/sharedStorage.ts` to use Supabase:

```typescript
import { supabase } from '@/lib/supabase';

// Example: Replace savePatient with Supabase
export const savePatient = async (patient: Patient) => {
  const { data, error } = await supabase
    .from('patients')
    .insert([patient]);
  
  if (error) throw error;
  broadcastChange();
  return data;
};

// Add real-time subscription
supabase
  .channel('patients')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, 
    () => broadcastChange()
  )
  .subscribe();
```

### Option 2: Use Firebase Realtime Database 🔥

1. Install Firebase: `npm install firebase`
2. Initialize Firebase in your app
3. Replace localStorage calls with Firebase Realtime Database calls
4. Enable real-time listeners

### Option 3: Custom Backend API 🛠️

1. Create a REST API (Node.js, Python, etc.)
2. Deploy to Vercel, Railway, or similar
3. Replace localStorage with fetch/axios calls
4. Add WebSocket for real-time updates

---

## Migration Steps

When you're ready to migrate to a real backend:

1. **Export current data**: Add an export function to download all localStorage data
2. **Set up backend**: Choose one of the options above
3. **Update storage functions**: Replace localStorage with API calls
4. **Test thoroughly**: Ensure all CRUD operations work
5. **Import data**: Load the exported data into the new backend
6. **Deploy**: Push changes and share the link

---

## Need Help?

Ask me to:
- "Connect Supabase to the EHR system"
- "Set up Firebase for real-time sharing"
- "Create an export function for current data"
