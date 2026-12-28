import mongoose from 'mongoose';

const smsDeviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    deviceKeyHash: {
      type: String,
      required: true,
      unique: true,
    },
    simSlot: {
      type: Number,
      enum: [0, 1],
      default: 0,
    },
    status: {
      type: String,
      enum: ['online', 'offline'],
      default: 'offline',
    },
    lastSeenAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('SmsDevice', smsDeviceSchema);