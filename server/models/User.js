const mongoose = require('mongoose');

const ROLES = ['farm_lead', 'picker', 'loader', 'truck'];

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    defaultRole: {
      type: String,
      enum: ROLES,
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    truckLabel: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    userId: this._id.toString(),
    email: this.email,
    displayName: this.displayName,
    defaultRole: this.defaultRole,
    phone: this.phone || '',
    truckLabel: this.truckLabel || '',
  };
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
