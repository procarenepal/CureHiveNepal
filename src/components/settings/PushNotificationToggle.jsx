import React, { useState } from 'react';
import { usePushNotificationContext } from '../../contexts/PushNotificationContext';
import toast from 'react-hot-toast';

const PushNotificationToggle = () => {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    enablePushNotifications,
    disablePushNotifications
  } = usePushNotificationContext();

  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    if (!isSupported) {
      toast.error('Push notifications are not supported in this browser');
      return;
    }

    if (permission === 'denied') {
      toast.error('Push notifications are blocked. Please enable them in your browser settings.');
      return;
    }

    setIsToggling(true);

    try {
      if (isSubscribed) {
        const success = await disablePushNotifications();
        if (success) {
          toast.success('Push notifications disabled');
        } else {
          toast.error('Failed to disable push notifications');
        }
      } else {
        const success = await enablePushNotifications();
        if (success) {
          toast.success('Push notifications enabled');
        } else {
          toast.error('Failed to enable push notifications');
        }
      }
    } catch (error) {
      console.error('Push notification toggle error:', error);
      toast.error('An error occurred while updating push notifications');
    } finally {
      setIsToggling(false);
    }
  };

  if (!isSupported) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center">
          <svg className="w-5 h-5 text-yellow-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <h3 className="text-sm font-medium text-yellow-800">Push notifications not supported</h3>
            <p className="text-sm text-yellow-700">Your browser doesn't support push notifications.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-gray-900">Push Notifications</h3>
          <p className="text-sm text-gray-500 mt-1">
            {isSubscribed 
              ? 'You will receive push notifications from MB Nepal' 
              : 'Enable to receive push notifications from MB Nepal'
            }
          </p>
          {permission === 'denied' && (
            <p className="text-sm text-red-600 mt-1">
              Notifications are blocked. Please enable them in your browser settings.
            </p>
          )}
        </div>
        <div className="ml-4">
          <button
            onClick={handleToggle}
            disabled={isToggling || isLoading || permission === 'denied'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
              isSubscribed ? 'bg-primary-500' : 'bg-gray-200'
            } ${isToggling || isLoading || permission === 'denied' ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ease-in-out ${
                isSubscribed ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
      
      {isToggling && (
        <div className="mt-3 flex items-center text-sm text-gray-600">
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Updating...
        </div>
      )}
    </div>
  );
};

export default PushNotificationToggle;
