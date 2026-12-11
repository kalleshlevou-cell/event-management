import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Event from '../models/Event';
import Booking from '../models/Booking';

/**
 * POST /api/events/:id/book
 * Book tickets for an event (any authenticated user)
 */
export const bookTickets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tickets } = req.body;

    // Validate ticket count: whole number >= 1
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      res.status(400).json({ message: 'tickets must be a whole number of at least 1' });
      return;
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    // Past events cannot be booked
    if (new Date(event.dateTime) <= new Date()) {
      res.status(400).json({ message: 'This event has already started or passed and cannot be booked' });
      return;
    }

    // Cannot exceed seats available
    if (tickets > event.seatsAvailable) {
      res.status(400).json({
        message: `Not enough seats available. Requested ${tickets} but only ${event.seatsAvailable} remain.`,
      });
      return;
    }

    // Create booking with price at time of booking
    const totalPrice = event.ticketPrice * tickets;

    const booking = await Booking.create({
      user: req.user!._id,
      event: event._id,
      tickets,
      totalPrice,
      status: 'confirmed',
      bookedAt: new Date(),
    });

    // Decrease seats
    event.seatsAvailable -= tickets;
    await event.save();

    res.status(201).json({ message: 'Booking confirmed', booking });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Booking failed', error: err.message });
  }
};

/**
 * GET /api/bookings/me
 * List the logged-in user's bookings
 */
export const getMyBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookings = await Booking.find({ user: req.user!._id })
      .populate('event', 'eventCode name venue category dateTime ticketPrice')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ bookings, count: bookings.length });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to fetch bookings', error: err.message });
  }
};

/**
 * POST /api/bookings/:id/cancel
 * Cancel a booking (only the owner, only before the event starts)
 */
export const cancelBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404).json({ message: 'Booking not found' });
      return;
    }

    // Only the user who made the booking can cancel it
    if (booking.user.toString() !== req.user!._id.toString()) {
      res.status(403).json({ message: 'You can only cancel your own bookings' });
      return;
    }

    // Cannot cancel twice
    if (booking.status === 'cancelled') {
      res.status(400).json({ message: 'This booking has already been cancelled' });
      return;
    }

    const event = await Event.findById(booking.event);
    if (!event) {
      res.status(404).json({ message: 'Event no longer exists' });
      return;
    }

    // Only before the event starts
    if (new Date(event.dateTime) <= new Date()) {
      res.status(400).json({ message: 'This event has already started; bookings can no longer be cancelled' });
      return;
    }

    // Mark cancelled and return tickets to the event
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    await booking.save();

    event.seatsAvailable += booking.tickets;
    await event.save();

    res.json({ message: 'Booking cancelled and seats returned', booking });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Cancellation failed', error: err.message });
  }
};
