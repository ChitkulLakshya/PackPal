const express = require("express");
const mongoose = require("mongoose");
const Trip = require("../models/Trip");
const auth = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const { sanitizeTrip } = require("../utils/sanitizeTrip");

const router = express.Router();
const MAX_TRIPS_PER_USER = 500;
const CLIENT_ID = /^[A-Za-z0-9_-]{1,64}$/;

// Protect all routes below
router.use(auth);

// POST /api/trips/save
router.post(
  "/save",
  asyncHandler(async (req, res) => {
    const {
      destination,
      coordinates,
      originCoordinates,
      destinations,
      tripType,
      startDate,
      endDate,
      weatherSummary,
      travelOptions,
      route,
      totalTime,
      totalCost,
      totalCO2,
    } = req.body;

    if (!tripType || !startDate || !endDate) {
      return res.status(400).json({ message: "tripType, startDate, endDate are required" });
    }
    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({ message: "The trip cannot end before it starts" });
    }

    const tripData = { userId: req.user.id, tripType, startDate, endDate, travelOptions, route };

    // Support both single destination and multi-destination trips
    if (Array.isArray(destinations) && destinations.length > 0) {
      Object.assign(tripData, { destinations, totalTime, totalCost, totalCO2 });
    } else if (destination) {
      Object.assign(tripData, { destination, coordinates, originCoordinates, weatherSummary });
    } else {
      return res.status(400).json({ message: "destination or destinations array is required" });
    }

    const trip = await Trip.create(tripData);
    return res.status(201).json(trip);
  })
);

// PUT /api/trips/sync/:clientId - create or update a full trip from a device
router.put(
  "/sync/:clientId",
  asyncHandler(async (req, res) => {
    const { clientId } = req.params;
    if (!CLIENT_ID.test(clientId)) return res.status(400).json({ message: "Trip id is not valid" });

    const { trip, error } = sanitizeTrip(req.body);
    if (error) return res.status(400).json({ message: error });

    const clientUpdatedAt = new Date(trip.updatedAt);
    const fields = {
      data: trip,
      clientId,
      clientUpdatedAt,
      destination: trip.stops.map((stop) => stop.name).join(" → "),
      tripType: trip.tripType,
      startDate: new Date(trip.startDate),
      endDate: new Date(trip.endDate),
    };

    // A trip saved by an older version is known to the app by its database id.
    const sameTrip = mongoose.isValidObjectId(clientId) ? { $or: [{ clientId }, { _id: clientId }] } : { clientId };
    const owned = { $and: [{ userId: req.user.id }, sameTrip] };

    // One conditional update, so two devices syncing at once cannot overwrite a newer copy.
    const updated = await Trip.findOneAndUpdate(
      { $and: [...owned.$and, { $or: [{ clientUpdatedAt: null }, { clientUpdatedAt: { $lte: clientUpdatedAt } }] }] },
      { $set: fields },
      { new: true }
    );
    if (updated) return res.json(updated);

    const newer = await Trip.findOne(owned);
    if (newer) return res.status(409).json({ message: "A newer version of this trip exists", trip: newer });

    if ((await Trip.countDocuments({ userId: req.user.id })) >= MAX_TRIPS_PER_USER) {
      return res.status(400).json({ message: "You have reached the maximum number of saved trips" });
    }

    try {
      const created = await Trip.create({ ...fields, userId: req.user.id });
      return res.status(201).json(created);
    } catch (err) {
      if (err.code !== 11000) throw err;
      // Another request created it a moment ago.
      return res
        .status(409)
        .json({ message: "This trip was just saved from another device", trip: await Trip.findOne(owned) });
    }
  })
);

// GET /api/trips/user/:id
router.get(
  "/user/:id",
  asyncHandler(async (req, res) => {
    if (req.params.id !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const trips = await Trip.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json(trips);
  })
);

// DELETE /api/trips/:id - accepts the database id or the app's own trip id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const match = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { clientId: id }] } : { clientId: id };
    const result = await Trip.deleteOne({ $and: [{ userId: req.user.id }, match] });
    if (result.deletedCount === 0) return res.status(404).json({ message: "Trip not found" });
    return res.json({ message: "Trip deleted" });
  })
);

module.exports = router;
