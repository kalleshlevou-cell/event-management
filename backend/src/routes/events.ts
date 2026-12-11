import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, requireAdmin } from '../middleware/auth';
import {
  createEvent,
  getEvents,
  searchEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../controllers/eventController';
import { bookTickets } from '../controllers/bookingController';

const router = Router();

// NOTE: /search must be declared before /:id so it is not treated as an id
router.get('/search', authenticate, searchEvents);

// Public-in-spirit but protected per spec
router.get('/', authenticate, getEvents);
router.get('/:id', authenticate, getEventById);

// Admin-only event management
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('eventCode').notEmpty().withMessage('eventCode is required'),
    body('name').notEmpty().isLength({ min: 3 }).withMessage('Name must be at least 3 characters'),
    body('venue').notEmpty().withMessage('Venue is required'),
    body('category').isIn(['concert', 'conference', 'sports', 'theatre', 'festival', 'other']).withMessage('Invalid category'),
    body('dateTime').notEmpty().withMessage('dateTime is required').custom((v) => !isNaN(Date.parse(v))).withMessage('dateTime must be a valid date'),
    body('ticketPrice').isFloat({ min: 0 }).withMessage('ticketPrice must be 0 or more'),
    body('seatsAvailable').isInt({ min: 1 }).withMessage('seatsAvailable must be a whole number of at least 1'),
  ],
  createEvent
);

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    body('eventCode').optional().notEmpty().withMessage('eventCode cannot be empty'),
    body('name').optional().isLength({ min: 3 }).withMessage('Name must be at least 3 characters'),
    body('ticketPrice').optional().isFloat({ min: 0 }).withMessage('ticketPrice must be 0 or more'),
  ],
  updateEvent
);

router.delete('/:id', authenticate, requireAdmin, deleteEvent);

// Add seats (Admin only)
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);

// Book tickets (any authenticated user)
router.post('/:id/book', authenticate, bookTickets);

export default router;
