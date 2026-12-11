import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Event from '../models/Event';
import Booking from '../models/Booking';
import User from '../models/User';

/**
 * GET /api/admin/stats
 * Aggregated analytics for the admin console. Runs three MongoDB
 * aggregation pipelines instead of loading documents into Node, so the
 * response stays cheap even with large collections.
 */
export const adminStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [eventTotals] = await Event.aggregate([
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          upcomingEvents: { $sum: { $cond: [{ $gte: ['$dateTime', new Date()] }, 1, 0] } },
          seatsAvailable: { $sum: '$seatsAvailable' },
          totalSeats: { $sum: '$totalSeats' },
        },
      },
    ]);

    const [bookingTotals] = await Booking.aggregate([
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          confirmedBookings: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
          cancelledBookings: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          ticketsSold: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$tickets', 0] },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$totalPrice', 0] },
          },
        },
      },
    ]);

    const [userTotals] = await User.aggregate([
      { $group: { _id: null, totalUsers: { $sum: 1 } } },
    ]);

    // Top upcoming events by confirmed tickets sold (join-style lookup)
    const topEvents = await Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          ticketsSold: { $sum: '$tickets' },
          revenue: { $sum: '$totalPrice' },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { ticketsSold: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'events',
          localField: '_id',
          foreignField: '_id',
          as: 'event',
        },
      },
      { $unwind: '$event' },
      {
        $project: {
          _id: 0,
          eventId: '$_id',
          name: '$event.name',
          eventCode: '$event.eventCode',
          dateTime: '$event.dateTime',
          ticketsSold: 1,
          revenue: 1,
          bookings: 1,
        },
      },
    ]);

    res.json({
      totals: {
        totalEvents: eventTotals?.totalEvents ?? 0,
        upcomingEvents: eventTotals?.upcomingEvents ?? 0,
        seatsAvailable: eventTotals?.seatsAvailable ?? 0,
        totalSeats: eventTotals?.totalSeats ?? 0,
        totalUsers: userTotals?.totalUsers ?? 0,
        totalBookings: bookingTotals?.totalBookings ?? 0,
        confirmedBookings: bookingTotals?.confirmedBookings ?? 0,
        cancelledBookings: bookingTotals?.cancelledBookings ?? 0,
        ticketsSold: bookingTotals?.ticketsSold ?? 0,
        revenue: bookingTotals?.revenue ?? 0,
      },
      topEvents,
    });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ message: 'Failed to compute stats', error: err.message });
  }
};
