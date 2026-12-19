import express from 'express';
import {
  createListing,
  deleteListing,
  getListingById,
  getListingMeta,
  getListings,
  getMyListings,
  updateListing,
} from '../controllers/listingController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import {
  requireFields,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.get('/meta', getListingMeta);
router.get('/my-listings', protect, authorize('host', 'admin'), getMyListings);

router
  .route('/')
  .get(getListings)
  .post(
    protect,
    authorize('host', 'admin'),
    requireFields([
      'title',
      'description',
      'propertyType',
      'location',
      'address',
      'coordinates',
      'pricePerNight',
      'images',
      'maxGuests',
      'bedrooms',
      'bathrooms',
    ]),
    createListing
  );

router
  .route('/:id')
  .get(validateObjectId('id'), getListingById)
  .put(validateObjectId('id'), protect, authorize('host', 'admin'), updateListing)
  .delete(
    validateObjectId('id'),
    protect,
    authorize('host', 'admin'),
    deleteListing
  );

export default router;
