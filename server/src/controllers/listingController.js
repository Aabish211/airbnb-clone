import { Booking } from '../models/Booking.js';
import { Listing, PROPERTY_TYPES, AMENITIES_LIST } from '../models/Listing.js';
import { Review } from '../models/Review.js';
import {
  buildListingFilter,
  buildSortOption,
  getPopularDestinations,
  normalizeImages,
} from '../services/listingService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getListingMeta = asyncHandler(async (_req, res) => {
  const destinations = await getPopularDestinations();
  res.status(200).json({
    success: true,
    propertyTypes: PROPERTY_TYPES,
    amenities: AMENITIES_LIST,
    popularDestinations: destinations,
  });
});

export const getListings = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = await buildListingFilter(req.query);
  const sortOption = buildSortOption(req.query.sort);

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .populate('hostId', 'name profilePicture createdAt')
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Listing.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    listings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  });
});

export const getListingById = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate('hostId', 'name profilePicture bio createdAt')
    .lean();

  if (!listing) {
    throw new ApiError(404, 'Property listing not found.');
  }

  res.status(200).json({
    success: true,
    listing,
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ hostId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  const listingIds = listings.map((l) => l._id);

  const bookingStats = await Booking.aggregate([
    { $match: { listingId: { $in: listingIds } } },
    {
      $group: {
        _id: '$listingId',
        totalBookings: { $sum: 1 },
        confirmedBookings: {
          $sum: { $cond: [{ $eq: ['$status', 'Confirmed'] }, 1, 0] },
        },
        pendingBookings: {
          $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
        },
        revenue: {
          $sum: {
            $cond: [{ $eq: ['$status', 'Confirmed'] }, '$totalPrice', 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(
    bookingStats.map((s) => [s._id.toString(), s])
  );

  const enrichedListings = listings.map((listing) => {
    const stat = statsMap.get(listing._id.toString()) || {
      totalBookings: 0,
      confirmedBookings: 0,
      pendingBookings: 0,
      revenue: 0,
    };
    return {
      ...listing,
      stats: {
        totalBookings: stat.totalBookings,
        confirmedBookings: stat.confirmedBookings,
        pendingBookings: stat.pendingBookings,
        revenue: stat.revenue,
      },
    };
  });

  res.status(200).json({
    success: true,
    count: enrichedListings.length,
    listings: enrichedListings,
  });
});

export const createListing = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    propertyType,
    location,
    address,
    coordinates,
    pricePerNight,
    images,
    amenities,
    maxGuests,
    bedrooms,
    bathrooms,
    isFeatured,
    instantBook,
  } = req.body;

  const normalizedImages = normalizeImages(images);
  if (normalizedImages.length === 0) {
    throw new ApiError(400, 'Please provide at least one property image.');
  }

  const lat = Number(coordinates?.lat);
  const lng = Number(coordinates?.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new ApiError(400, 'Valid latitude and longitude coordinates are required.');
  }

  const listing = await Listing.create({
    title,
    description,
    propertyType,
    location,
    address,
    coordinates: { lat, lng },
    pricePerNight: Number(pricePerNight),
    images: normalizedImages,
    amenities: Array.isArray(amenities) ? amenities : [],
    maxGuests: Number(maxGuests),
    bedrooms: Number(bedrooms),
    bathrooms: Number(bathrooms),
    hostId: req.user._id,
    isFeatured: req.user.role === 'admin' ? Boolean(isFeatured) : false,
    instantBook: instantBook === undefined ? true : Boolean(instantBook),
  });

  const populated = await listing.populate('hostId', 'name profilePicture createdAt');

  res.status(201).json({
    success: true,
    message: 'Property listing created successfully.',
    listing: populated,
  });
});

export const updateListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new ApiError(404, 'Property listing not found.');
  }

  if (
    listing.hostId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to modify this listing.');
  }

  const allowedUpdates = [
    'title',
    'description',
    'propertyType',
    'location',
    'address',
    'pricePerNight',
    'amenities',
    'maxGuests',
    'bedrooms',
    'bathrooms',
    'instantBook',
  ];

  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) {
      listing[field] = req.body[field];
    }
  }

  if (req.body.coordinates !== undefined) {
    const lat = Number(req.body.coordinates.lat);
    const lng = Number(req.body.coordinates.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new ApiError(400, 'Valid coordinates (lat, lng) are required.');
    }
    listing.coordinates = { lat, lng };
  }

  if (req.body.images !== undefined) {
    const normalized = normalizeImages(req.body.images);
    if (normalized.length === 0) {
      throw new ApiError(400, 'At least one property image is required.');
    }
    listing.images = normalized;
  }

  if (req.body.isFeatured !== undefined && req.user.role === 'admin') {
    listing.isFeatured = Boolean(req.body.isFeatured);
  }

  await listing.save();
  await listing.populate('hostId', 'name profilePicture createdAt');

  res.status(200).json({
    success: true,
    message: 'Listing updated successfully.',
    listing,
  });
});

export const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new ApiError(404, 'Property listing not found.');
  }

  if (
    listing.hostId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to delete this listing.');
  }

  const activeFutureBookings = await Booking.countDocuments({
    listingId: listing._id,
    status: { $in: ['Pending', 'Confirmed'] },
    checkOut: { $gt: new Date() },
  });

  if (activeFutureBookings > 0) {
    throw new ApiError(
      409,
      'Cannot delete a listing with active upcoming or ongoing bookings. Please cancel them first.'
    );
  }

  await Promise.all([
    Booking.deleteMany({ listingId: listing._id }),
    Review.deleteMany({ listingId: listing._id }),
    Listing.deleteOne({ _id: listing._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully.',
  });
});
