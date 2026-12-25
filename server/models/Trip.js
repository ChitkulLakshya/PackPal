const mongoose = require("mongoose");
const { TRIP_TYPES } = require("../utils/sanitizeTrip");

const point = { lat: { type: Number }, lon: { type: Number } };

const tripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // Id the app gives a trip on the device, so the same trip can be found again when it syncs.
    clientId: { type: String },
    // The full packing document (items, bags, tasks...). Always goes through sanitizeTrip first.
    data: { type: mongoose.Schema.Types.Mixed },
    clientUpdatedAt: { type: Date },

    // Fields below are also used by trips saved before packing lists were synced.
    destination: { type: String, trim: true },
    destinations: [
      {
        name: { type: String, required: true },
        coordinates: point,
      },
    ],
    coordinates: point,
    originCoordinates: point,
    tripType: { type: String, enum: TRIP_TYPES, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    weatherSummary: { type: String },
    travelOptions: [
      {
        mode: { type: String },
        timeH: { type: Number },
        cost: { type: Number },
        fastest: { type: Boolean },
        cheapest: { type: Boolean },
      },
    ],
    route: { type: [[Number]] }, // array of [lat, lon]
    totalTime: { type: Number }, // hours
    totalCost: { type: Number },
    totalCO2: { type: Number }, // kg
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Partial, because trips saved by older versions have no clientId.
tripSchema.index(
  { userId: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: "string" } } }
);

module.exports = mongoose.model("Trip", tripSchema);
