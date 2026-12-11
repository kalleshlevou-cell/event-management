import { Response } from 'express';
import { validationResult } from 'express-validator';
import { AuthRequest } from '../middleware/auth';
import Event from '../models/Event';

/**
 * POST /api/events
 * Create a new event (Admin only)
 */
export const createEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Validation failed', errors: errors.array() });
      return;
    }

    const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, description, imageUrl } = req.body;

    // Check for duplicate event code
    const existing = await Event.findOne({ eventCode: eventCode.toUpperCase() });
    if (existing) {
      res.status(409).json({ message: `Event code "${eventCode}" is already in use` });
      return;
    }

    const event = await Event.create({
      eventCode: eventCode.toUpperCase(),
      name,
      venue,
      category,
      dateTime: new Date(dateTime),
      ticketPrice,
      seatsAvailable,
      totalSeats: seatsAvailable,
      description,
      imageUrl,
      createdBy: req.user!._id,
    });

    res.status(201).json({ message: 'Event created successfully', event });
  } catch (error: unknown) {
    const err = error as Error & { code?: number };
    if (err.code === 11000) {
      res.status(409).json({ message: 'Event code already exists' });
    } else {
      res.status(500).json({ message: 'Failed to create event', error: err.message });
    }
  }
};

/** Shared pagination helper: validates ?page and ?limit into skip/take. */
const parsePagination = (query: Record<string, unknown>): { page: number; limit: number; skip: number } => {
  const page = Math.max(1, parseInt(String(query.page ?? '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? '24'), 10) || 24));
  return { page, limit, skip: (page - 1) * limit };
};

/**
 * GET /api/events?page=&limit=&sort=asc|desc
 * List upcoming events with pagination. Queries use lean() so plain
 * JavaScript objects are returned instead of hydrated Mongoose documents,
 * which measurably reduces response time and allocation on large lists.
 */
export const getEvents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const sortDir = req.query.sort === 'desc' ? -1 : 1;
    const filter = { dateTime: { $gte: new Date() } };

    // Count and fetch in parallel; only the page's documents cross the wire
    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ dateTime: sortDir })
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email')
        .lean(),
      Event.countDocuments(filter),
    ]);

    res.json({
      events,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
      count: events.length,
    });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
};

/**
 * GET /api/events/search
 * Search events by name, venue, category, date range or price range,
 * with pagination and lean() reads for fast payloads.
 */
export const searchEvents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { q, category, dateFrom, dateTo, priceMin, priceMax, venue } = req.query;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (q) {
      filter.$or = [
        { name: { $regex: q as string, $options: 'i' } },
        { venue: { $regex: q as string, $options: 'i' } },
        { description: { $regex: q as string, $options: 'i' } },
      ];
    }

    if (venue) {
      filter.venue = { $regex: venue as string, $options: 'i' };
    }

    if (category) {
      filter.category = category;
    }

    if (dateFrom || dateTo) {
      filter.dateTime = {};
      if (dateFrom) filter.dateTime.$gte = new Date(dateFrom as string);
      if (dateTo) filter.dateTime.$lte = new Date(dateTo as string);
    } else {
      // Default: only future events
      filter.dateTime = { $gte: new Date() };
    }

    if (priceMin !== undefined || priceMax !== undefined) {
      filter.ticketPrice = {};
      if (priceMin !== undefined) filter.ticketPrice.$gte = Number(priceMin);
      if (priceMax !== undefined) filter.ticketPrice.$lte = Number(priceMax);
    }

    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);

    const [events, total] = await Promise.all([
      Event.find(filter).sort({ dateTime: 1 }).skip(skip).limit(limit).lean(),
      Event.countDocuments(filter),
    ]);

    res.json({
      events,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
      count: events.length,
    });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Search failed', error: err.message });
  }
};

/**
 * GET /api/events/:id
 * Get a single event by ID (lean read)
 */
export const getEventById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('createdBy', 'name email')
      .lean();
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    res.json({ event });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to fetch event', error: err.message });
  }
};

/**
 * PUT /api/events/:id
 * Update an event (Admin only)
 */
export const updateEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Validation failed', errors: errors.array() });
      return;
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    const { eventCode, name, venue, category, dateTime, ticketPrice, description, imageUrl } = req.body;

    // Check for duplicate event code (excluding current event)
    if (eventCode && eventCode.toUpperCase() !== event.eventCode) {
      const duplicate = await Event.findOne({ eventCode: eventCode.toUpperCase() });
      if (duplicate) {
        res.status(409).json({ message: `Event code "${eventCode}" is already in use` });
        return;
      }
      event.eventCode = eventCode.toUpperCase();
    }

    if (name !== undefined) event.name = name;
    if (venue !== undefined) event.venue = venue;
    if (category !== undefined) event.category = category;
    if (dateTime !== undefined) event.dateTime = new Date(dateTime);
    if (ticketPrice !== undefined) event.ticketPrice = ticketPrice;
    if (description !== undefined) event.description = description;
    if (imageUrl !== undefined) event.imageUrl = imageUrl;

    await event.save();

    res.json({ message: 'Event updated successfully', event });
  } catch (error: unknown) {
    const err = error as Error & { code?: number };
    if (err.code === 11000) {
      res.status(409).json({ message: 'Event code already exists' });
    } else {
      res.status(500).json({ message: 'Failed to update event', error: err.message });
    }
  }
};

/**
 * DELETE /api/events/:id
 * Delete an event (Admin only)
 */
export const deleteEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    res.json({ message: 'Event deleted successfully' });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to delete event', error: err.message });
  }
};

/**
 * POST /api/events/:id/add-seats
 * Add seats to an event (Admin only)
 */
export const addSeats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { seats } = req.body;

    if (!seats || typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
      res.status(400).json({ message: 'seats must be a whole number of at least 1' });
      return;
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    event.seatsAvailable += seats;
    event.totalSeats += seats;
    await event.save();

    res.json({ message: `${seats} seats added successfully`, event });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to add seats', error: err.message });
  }
};
