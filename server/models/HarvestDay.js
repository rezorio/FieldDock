const mongoose = require('mongoose');

const harvestDaySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    cropLabel: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

harvestDaySchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    code: this.code,
    name: this.name,
    cropLabel: this.cropLabel || '',
    createdAt: this.createdAt,
    active: this.active,
  };
};

module.exports = mongoose.model('HarvestDay', harvestDaySchema);
