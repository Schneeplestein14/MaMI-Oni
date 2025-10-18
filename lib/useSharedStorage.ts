import { useEffect, useState } from 'react';
import { addStorageListener, removeStorageListener } from './storage';

/**
 * Hook to sync data across browser tabs in real-time
 * When data changes in one tab, all other tabs will automatically update
 */
export function useSharedStorage() {
  const [updateTrigger, setUpdateTrigger] = useState(0);

  useEffect(() => {
    const handleStorageChange = () => {
      setUpdateTrigger(prev => prev + 1);
    };

    addStorageListener(handleStorageChange);

    return () => {
      removeStorageListener(handleStorageChange);
    };
  }, []);

  return updateTrigger;
}
