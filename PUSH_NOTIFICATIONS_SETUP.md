# Web Push Notifications Setup Guide

## Backend Setup

### 1. Install Dependencies
```bash
cd backend
npm install web-push
```

### 2. Generate VAPID Keys
```bash
npx web-push generate-vapid-keys
```

### 3. Add VAPID Keys to Environment
Add the generated keys to your `backend/.env` file:
```env
VAPID_PUBLIC_KEY=your_generated_public_key
VAPID_PRIVATE_KEY=your_generated_private_key
```

### 4. Add Frontend VAPID Key
Add the public key to your frontend `.env` file:
```env
VITE_VAPID_PUBLIC_KEY=your_generated_public_key
```

## VPS Configuration

### 1. HTTPS is Required
- Service Workers only work over HTTPS
- Ensure your VPS has a valid SSL certificate
- Configure your web server to serve over HTTPS

### 2. Service Worker Headers
Add these headers to your web server configuration:

**For Apache** (add to `.htaccess` or Apache config):
```apache
<Files "sw.js">
    Header set Service-Worker-Allowed "/"
    Header set Cache-Control "no-cache, no-store, must-revalidate"
</Files>
```

**For Nginx**:
```nginx
location /sw.js {
    add_header Service-Worker-Allowed "/";
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}
```

### 3. Build Configuration
Ensure `sw.js` is copied to your build output. The file is already in `public/sw.js` and will be automatically copied by Vite.

## Usage

### Admin Panel
1. Go to `/admin/notifications`
2. Use the "Create Notification" tab
3. Choose "All Users" or "Specific User"
4. Fill in title, message, and optional icon/URL
5. Click "Send Push Notification"

### User Settings
Users can enable/disable push notifications in their account settings. The toggle component is available at `src/components/settings/PushNotificationToggle.jsx`.

## API Endpoints

- `POST /api/push/subscribe` - Subscribe user to push notifications
- `POST /api/push/unsubscribe` - Unsubscribe user from push notifications
- `GET /api/push/status` - Get user's subscription status
- `POST /api/push/send/user` - Send push to specific user (admin only)
- `POST /api/push/send/all` - Send push to all users (admin only)
- `GET /api/push/subscribers/count` - Get subscriber count (admin only)
- `GET /api/push/subscribers` - Get all subscribers (admin only)

## Testing

1. Ensure HTTPS is enabled
2. Open browser developer tools
3. Check Application > Service Workers tab
4. Verify service worker is registered
5. Test push notification from admin panel
6. Check browser notifications appear

## Troubleshooting

- **Service Worker not registering**: Check HTTPS and headers
- **Push notifications not working**: Verify VAPID keys match
- **Permission denied**: User needs to allow notifications in browser
- **Subscription failed**: Check network and API endpoints
