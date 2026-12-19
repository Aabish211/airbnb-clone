import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { normalizeToUtcDate } from './bookingService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const normalizeImages = (images) => {
  if (!Array.isArray(images)) return [];
  return images
    .map((item) => {
      if (typeof item === 'string') {
        const trimmed = item.trim();
        return trimmed ? { url: trimmed, publicId: '' } : null;
      }
      if (item && typeof item === 'object' && item.url) {
        return {
          url: String(item.url).trim(),
          publicId: item.publicId ? String(item.publicId).trim() : '',
        };
      }
      return null;
    })
    .filter(Boolean);
};

export const buildListingFilter = async (query) => {
  const filter = {};

  const searchTerm = (query.search || query.location || '').trim();
  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
    filter.$or = [
      { location: regex },
      { title: regex },
      { address: regex },
      { propertyType: regex },
    ];
  }

  if (query.propertyType && query.propertyType !== 'All') {
    const types = String(query.propertyType)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (types.length === 1) {
      filter.propertyType = types[0];
    } else if (types.length > 1) {
      filter.propertyType = { $in: types };
    }
  }

  if (query.minPrice || query.maxPrice) {
    filter.pricePerNight = {};
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (!Number.isNaN(min)) filter.pricePerNight.$gte = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (!Number.isNaN(max)) filter.pricePerNight.$lte = max;
    }
    if (Object.keys(filter.pricePerNight).length === 0) {
      delete filter.pricePerNight;
    }
  }

  if (query.guests) {
    const guests = Number(query.guests);
    if (!Number.isNaN(guests) && guests > 0) {
      filter.maxGuests = { $gte: guests };
    }
  }

  if (query.bedrooms) {
    const bedrooms = Number(query.bedrooms);
    if (!Number.isNaN(bedrooms) && bedrooms > 0) {
      filter.bedrooms = { $gte: bedrooms };
    }
  }

  if (query.amenities) {
    const amenities = Array.isArray(query.amenities)
      ? query.amenities
      : String(query.amenities)
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean);
    if (amenities.length > 0) {
      filter.amenities = { $all: amenities };
    }
  }

  if (query.featured === 'true') {
    filter.isFeatured = true;
  }

  if (query.hostId) {
    filter.hostId = query.hostId;
  }

  // Optional map viewport bounds filtering
  if (
    query.north !== undefined &&
    query.south !== undefined &&
    query.east !== undefined &&
    query.west !== undefined
  ) {
    const north = Number(query.north);
    const south = Number(query.south);
    const east = Number(query.east);
    const west = Number(query.west);
    if (
      ![north, south, east, west].some((n) => Number.isNaN(n))
    ) {
      filter['coordinates.lat'] = { $gte: south, $lte: north };
      filter['coordinates.lng'] = { $gte: west, $lte: east };
    }
  }

  // Optional date availability filter
  if (query.checkIn && query.checkOut) {
    const checkIn = normalizeToUtcDate(query.checkIn);
    const checkOut = normalizeToUtcDate(query.checkOut);
    if (checkIn && checkOut && checkOut > checkIn) {
      const conflictingListingIds = await Booking.distinct('listingId', {
        status: 'Confirmed',
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn },
      });
      if (conflictingListingIds.length > 0) {
        filter._id = { $nin: conflictingListingIds };
      }
    }
  }

  return filter;
};

export const buildSortOption = (sort) => {
  switch (sort) {
    case 'price_asc':
      return { pricePerNight: 1, createdAt: -1 };
    case 'price_desc':
      return { pricePerNight: -1, createdAt: -1 };
    case 'rating_desc':
      return { averageRating: -1, reviewCount: -1, createdAt: -1 };
    case 'newest':
      return { createdAt: -1 };
    default:
      return { isFeatured: -1, averageRating: -1, createdAt: -1 };
  }
};

export const getPopularDestinations = async () => {
  return Listing.aggregate([
    {
      $group: {
        _id: '$location',
        count: { $sum: 1 },
        avgPrice: { $avg: '$pricePerNight' },
        topImage: { $first: { $arrayElemAt: ['$images.url', 0] } },
        avgRating: { $avg: '$averageRating' },
      },
    },
    { $sort: { count: -1, avgRating: -1 } },
    { $limit: 6 },
    {
      $project: {
        _id: 0,
        location: '$_id',
        count: 1,
        avgPrice: { $round: ['$avgPrice', 0] },
        image: '$topImage',
      },
    },
  ]);
};
