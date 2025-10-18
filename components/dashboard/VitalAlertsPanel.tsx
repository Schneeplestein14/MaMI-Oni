import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface VitalNotification {
  id: string;
  patientId: string;
  patientName: string;
  alerts: string[];
  timestamp: string;
  acknowledgedBy: string[];
}

export default function VitalAlertsPanel() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<VitalNotification[]>([]);

  useEffect(() => {
    loadNotifications();
    // Poll for new notifications every 10 seconds
    const interval = setInterval(loadNotifications, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = () => {
    const stored = JSON.parse(localStorage.getItem('vital_notifications') || '[]');
    setNotifications(stored);
  };

  const handleAcknowledge = (notificationId: string) => {
    if (!user) return;

    const updated = notifications.map(notif => {
      if (notif.id === notificationId) {
        return {
          ...notif,
          acknowledgedBy: [...notif.acknowledgedBy, user.fullName],
        };
      }
      return notif;
    });

    setNotifications(updated);
    localStorage.setItem('vital_notifications', JSON.stringify(updated));
  };

  const unacknowledgedCount = notifications.filter(
    n => !n.acknowledgedBy.includes(user?.fullName || '')
  ).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Bell className="h-5 w-5 mr-2" />
            Vital Signs Alerts
          </div>
          {unacknowledgedCount > 0 && (
            <Badge variant="destructive" className="ml-2">
              {unacknowledgedCount} New
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Automatic notifications for abnormal vital signs
        </CardDescription>
      </CardHeader>
      <CardContent>
        {notifications.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No vital sign alerts</p>
          </div>
        ) : (
          <ScrollArea className="h-[500px]">
            <div className="space-y-3">
              {notifications.map((notification) => {
                const isAcknowledged = notification.acknowledgedBy.includes(user?.fullName || '');
                
                return (
                  <Card 
                    key={notification.id} 
                    className={isAcknowledged ? 'bg-gray-50 border-gray-300' : 'bg-red-50 border-red-300'}
                  >
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-semibold text-lg">{notification.patientName}</p>
                          <p className="text-xs text-gray-600">
                            {new Date(notification.timestamp).toLocaleString()}
                          </p>
                        </div>
                        {isAcknowledged ? (
                          <Badge variant="secondary" className="flex items-center">
                            <Check className="h-3 w-3 mr-1" />
                            Acknowledged
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="flex items-center">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Urgent
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-2 mb-3">
                        <p className="text-sm font-semibold text-red-700">Abnormal Readings:</p>
                        <ul className="list-disc ml-5 space-y-1">
                          {notification.alerts.map((alert, idx) => (
                            <li key={idx} className="text-sm text-red-800">{alert}</li>
                          ))}
                        </ul>
                      </div>

                      {notification.acknowledgedBy.length > 0 && (
                        <div className="text-xs text-gray-600 mb-2">
                          <p className="font-medium">Acknowledged by:</p>
                          <p>{notification.acknowledgedBy.join(', ')}</p>
                        </div>
                      )}

                      {!isAcknowledged && (
                        <Button 
                          onClick={() => handleAcknowledge(notification.id)}
                          className="w-full"
                          size="sm"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Acknowledge Alert
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
