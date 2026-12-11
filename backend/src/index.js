const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/error.middleware');
const activityTracker = require('./middleware/activityTracker.middleware');
const path = require('path');
const jwt = require('jsonwebtoken');
const User = require('./models/user.model');
const UserSession = require('./models/userSession.model');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Body parser
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Enable CORS
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Activity tracking middleware
app.use(activityTracker);

// Mount routers
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/media', require('./routes/media.routes'));
app.use('/api/vendors', require('./routes/vendor.routes'));
app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/brands', require('./routes/brand.routes'));
app.use('/api/clinic-setup-packages', require('./routes/clinicSetupPackage.routes'));
app.use('/api/clinic-inquiries', require('./routes/clinicInquiry.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/products', require('./routes/nearExpiry.routes'));
app.use('/api/settings', require('./routes/settings.routes'));
app.use('/api/admin/settings', require('./routes/admin-settings.routes'));
app.use('/api/admin/settings/attributes', require('./routes/admin-attribute-settings.routes'));
app.use('/api', require('./routes/review.routes')); // Mount review routes
app.use('/api/wishlist', require('./routes/wishlist.routes')); // Mount wishlist routes
app.use('/api/cart', require('./routes/cart.routes')); // Mount cart routes
app.use('/api/search', require('./routes/search.routes')); // Mount search routes
app.use('/api/activity', require('./routes/activity.routes')); // Mount activity routes
app.use('/api/orders', require('./routes/order.routes')); // Mount order routes
app.use('/api/bulk-orders', require('./routes/bulkOrder.routes')); // Mount bulk order routes
app.use('/api/chat', require('./routes/chat.routes')); // Mount chat routes
app.use('/api/notifications', require('./routes/notification.routes')); // Mount notification routes
app.use('/api/test', require('./routes/test.routes')); // Mount test routes
app.use('/api/sessions', require('./routes/session.routes')); // Mount session routes
app.use('/api/push', require('./routes/pushNotification.routes')); // Mount push notification routes
app.use('/api/events', require('./routes/event.routes')); // Mount events routes

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const MAX_PORT_ATTEMPTS = 10;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Store active users: userId -> { socketId, lastHeartbeat }
const activeUsers = new Map();

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = user._id.toString();
    socket.userRole = user.role;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User ${socket.userId} connected with role ${socket.userRole}`);

  // Only track regular users
  if (socket.userRole === 'user') {
    // Add user to active users map
    activeUsers.set(socket.userId, {
      socketId: socket.id,
      lastHeartbeat: new Date(),
      connectedAt: new Date()
    });

    // Broadcast updated active user count to all admin clients
    io.emit('active-users-count', {
      count: activeUsers.size,
      userIds: Array.from(activeUsers.keys())
    });

    // Emit user connected event to admin clients
    io.emit('user-connected', {
      userId: socket.userId,
      timestamp: new Date()
    });
  }

  // Handle heartbeat from regular users
  socket.on('heartbeat', async (data) => {
    if (socket.userRole === 'user') {
      const userData = activeUsers.get(socket.userId);
      if (userData) {
        userData.lastHeartbeat = new Date();
        activeUsers.set(socket.userId, userData);

        // Update lastActive in database
        try {
          const activeSession = await UserSession.findOne({
            userId: socket.userId,
            isActive: true
          }).sort({ loginTime: -1 });

          if (activeSession) {
            activeSession.lastActive = new Date();
            await activeSession.save();
          }
        } catch (error) {
          console.error('Heartbeat database update error:', error);
        }
      }
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    console.log(`User ${socket.userId} disconnected`);

    if (socket.userRole === 'user' && activeUsers.has(socket.userId)) {
      // Remove user from active users
      activeUsers.delete(socket.userId);

      // End session in database
      try {
        const activeSession = await UserSession.findOne({
          userId: socket.userId,
          isActive: true
        }).sort({ loginTime: -1 });

        if (activeSession) {
          const logoutTime = new Date();
          const sessionDuration = logoutTime - activeSession.loginTime;

          activeSession.logoutTime = logoutTime;
          activeSession.sessionDuration = sessionDuration;
          activeSession.isActive = false;
          await activeSession.save();
        }
      } catch (error) {
        console.error('Session cleanup on disconnect error:', error);
      }

      // Broadcast updated active user count to all admin clients
      io.emit('active-users-count', {
        count: activeUsers.size,
        userIds: Array.from(activeUsers.keys())
      });

      // Emit user disconnected event to admin clients
      io.emit('user-disconnected', {
        userId: socket.userId,
        timestamp: new Date()
      });
    }
  });
});

// Cleanup inactive sessions every 60 seconds
setInterval(async () => {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  for (const [userId, userData] of activeUsers.entries()) {
    if (userData.lastHeartbeat < fifteenMinutesAgo) {
      console.log(`Cleaning up inactive user: ${userId}`);

      // Remove from active users
      activeUsers.delete(userId);

      // Broadcast updated count
      io.emit('active-users-count', {
        count: activeUsers.size,
        userIds: Array.from(activeUsers.keys())
      });

      // Emit user disconnected event
      io.emit('user-disconnected', {
        userId: userId,
        timestamp: new Date()
      });
    }
  }

  // Also close out any DB session left isActive:true with a stale lastActive,
  // independent of the in-memory activeUsers map above. The map only reflects
  // sockets connected since the server last started, so a session whose socket
  // existed before a restart/crash would otherwise stay "online" forever —
  // this closes it out based on its own lastActive, giving an accurate duration.
  try {
    await UserSession.updateMany(
      {
        isActive: true,
        lastActive: { $lt: fifteenMinutesAgo }
      },
      [
        {
          $set: {
            isActive: false,
            logoutTime: '$lastActive',
            sessionDuration: { $subtract: ['$lastActive', '$loginTime'] }
          }
        }
      ]
    );
  } catch (error) {
    console.error('Stale session DB cleanup error:', error);
  }
}, 60000); // Run every 60 seconds

const startServer = () => {
  try {
    server.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      console.log(`Socket.IO server initialized`);
    });

    server.on('error', (e) => {
      console.error('Server error:', e);
      process.exit(1);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();