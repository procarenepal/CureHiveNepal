const Event = require('../models/event.model');
const ApiError = require('../utils/ApiError');

// @desc    Get all events
// @route   GET /api/events
// @access  Public
exports.getEvents = async (req, res, next) => {
  try {
    const { timeFilter, status } = req.query;
    
    let query = { isActive: true };
    const now = new Date();

    // If admin is requesting, they might want all active/inactive
    if (req.user && req.user.role === 'admin' && req.query.all === 'true') {
      query = {}; 
    }

    if (status) {
      query.status = status;
    }

    if (timeFilter === 'upcoming') {
      query.date = { $gte: now };
    } else if (timeFilter === 'previous') {
      query.date = { $lt: now };
    }
    
    // For 'latest', we can sort by createdAt desc. For others, maybe date asc/desc.
    let sort = { date: 1 }; // Default sort by upcoming date
    
    if (timeFilter === 'previous') {
      sort = { date: -1 }; // For previous events, show most recent past first
    } else if (timeFilter === 'latest') {
      sort = { createdAt: -1 }; // Show most recently added events
      delete query.date; // Latest usually implies all active, sorted by created
    }

    const events = await Event.find(query).sort(sort);

    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
exports.getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError(404, `Event not found with id of ${req.params.id}`));
    }

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new event
// @route   POST /api/events
// @access  Private/Admin
exports.createEvent = async (req, res, next) => {
  try {
    const event = await Event.create(req.body);

    res.status(201).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private/Admin
exports.updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError(404, `Event not found with id of ${req.params.id}`));
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private/Admin
exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError(404, `Event not found with id of ${req.params.id}`));
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};
