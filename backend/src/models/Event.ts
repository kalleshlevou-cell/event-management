import mongoose, { Document, Schema } from 'mongoose';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'festival' | 'other';

export interface IEvent extends Document {
  _id: mongoose.Types.ObjectId;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats: number;
  description?: string;
  imageUrl?: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]+$/, 'Event code must contain only letters, numbers, hyphens, and underscores'],
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [200, 'Event name cannot exceed 200 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      maxlength: [300, 'Venue cannot exceed 300 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['concert', 'conference', 'sports', 'theatre', 'festival', 'other'],
        message: '{VALUE} is not a valid category',
      },
    },
    dateTime: {
      type: Date,
      required: [true, 'Date and time is required'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'Seats available is required'],
      min: [0, 'Seats available cannot be negative'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'Total seats must be at least 1'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Indexes for search performance
eventSchema.index({ category: 1 });
eventSchema.index({ dateTime: 1 });
eventSchema.index({ ticketPrice: 1 });

export default mongoose.model<IEvent>('Event', eventSchema);
