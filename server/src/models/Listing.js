import mongoose from 'mongoose';

export const PROPERTY_TYPES = [
  'Apartment',
  'House',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Beachfront',
  'Tiny Home',
  'Boutique Hotel',
  'Treehouse',
];

export const AMENITIES_LIST = [
  'WiFi',
  'Kitchen',
  'Pool',
  'Air Conditioning',
  'Free Parking',
  'Workspace',
  'Washer',
  'TV',
  'Hot Tub',
  'Pet Friendly',
  'Ocean View',
  'Fireplace',
  'Gym',
  'EV Charger',
];

const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    publicId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Listing title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    propertyType: {
      type: String,
      required: [true, 'Property type is required'],
      enum: {
        values: PROPERTY_TYPES,
        message: 'Invalid property type',
      },
    },
    location: {
      type: String,
      required: [true, 'Location (City, Country/State) is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    address: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
      maxlength: [200, 'Address cannot exceed 200 characters'],
    },
    coordinates: {
      lat: {
        type: Number,
        required: [true, 'Latitude is required'],
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90'],
      },
      lng: {
        type: Number,
        required: [true, 'Longitude is required'],
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180'],
      },
    },
    pricePerNight: {
      type: Number,
      required: [true, 'Price per night is required'],
      min: [1, 'Price per night must be at least $1'],
      max: [50000, 'Price per night cannot exceed $50,000'],
    },
    images: {
      type: [imageSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one property image is required',
      },
    },
    amenities: {
      type: [String],
      default: [],
    },
    maxGuests: {
      type: Number,
      required: [true, 'Maximum guests is required'],
      min: [1, 'Maximum guests must be at least 1'],
      max: [30, 'Maximum guests cannot exceed 30'],
    },
    bedrooms: {
      type: Number,
      required: [true, 'Number of bedrooms is required'],
      min: [0, 'Bedrooms cannot be negative'],
      max: [30, 'Bedrooms cannot exceed 30'],
    },
    bathrooms: {
      type: Number,
      required: [true, 'Number of bathrooms is required'],
      min: [0.5, 'Bathrooms must be at least 0.5'],
      max: [30, 'Bathrooms cannot exceed 30'],
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Host ID is required'],
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    instantBook: {
      type: Boolean,
      default: true,
    },
    bookingLockUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

listingSchema.index({
  title: 'text',
  location: 'text',
  address: 'text',
  description: 'text',
});
listingSchema.index({ propertyType: 1, pricePerNight: 1, maxGuests: 1 });
listingSchema.index({ averageRating: -1, createdAt: -1 });
listingSchema.index({ 'coordinates.lat': 1, 'coordinates.lng': 1 });

export const Listing = mongoose.model('Listing', listingSchema);
