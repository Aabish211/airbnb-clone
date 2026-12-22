import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import vercelHandler from '../api/index.js';
import { createApp } from '../src/app.js';
import { Booking } from '../src/models/Booking.js';
import { User } from '../src/models/User.js';
import { seedDatabase } from '../src/utils/seed.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mongoServer;
let app;

const futureDate = (daysFromNow) => {
  const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    .toISOString()
    .slice(0, 10);
};

describe('StayScape API Integration Tests', () => {
  let hostToken;
  let host2Token;
  let guestToken;
  let guest2Token;
  let guestId;
  let listingId;
  let requestListingId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('GET /api/health returns healthy status and connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('Auth: registers host and guest, hashes passwords, rejects duplicates, logs in', async () => {
    const hostRes = await request(app).post('/api/auth/register').send({
      name: 'Host One',
      email: 'host1@example.com',
      password: 'Password123!',
      role: 'host',
    });
    assert.equal(hostRes.status, 201);
    assert.ok(hostRes.body.token);
    assert.equal(hostRes.body.user.role, 'host');
    assert.equal(hostRes.body.user.password, undefined);
    hostToken = hostRes.body.token;

    const hostInDb = await User.findOne({ email: 'host1@example.com' }).select('+password');
    assert.notEqual(hostInDb.password, 'Password123!');

    const host2Res = await request(app).post('/api/auth/register').send({
      name: 'Host Two',
      email: 'host2@example.com',
      password: 'Password123!',
      role: 'host',
    });
    host2Token = host2Res.body.token;

    const guestRes = await request(app).post('/api/auth/register').send({
      name: 'Guest One',
      email: 'guest1@example.com',
      password: 'Password123!',
    });
    assert.equal(guestRes.status, 201);
    assert.equal(guestRes.body.user.role, 'guest');
    guestToken = guestRes.body.token;
    guestId = guestRes.body.user._id;

    const guest2Res = await request(app).post('/api/auth/register').send({
      name: 'Guest Two',
      email: 'guest2@example.com',
      password: 'Password123!',
    });
    guest2Token = guest2Res.body.token;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Dup',
      email: 'guest1@example.com',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: '  Guest1@Example.COM  ',
      password: 'Password123!',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const badLoginRes = await request(app).post('/api/auth/login').send({
      email: 'guest1@example.com',
      password: 'WrongPassword',
    });
    assert.equal(badLoginRes.status, 401);

    const missingUserLogin = await request(app).post('/api/auth/login').send({
      email: 'doesnotexist@example.com',
      password: 'Password123!',
    });
    assert.equal(missingUserLogin.status, 401);

    // Ensure updating profile does not double-hash password
    const profRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ bio: 'Updated bio' });
    assert.equal(profRes.status, 200);

    const postProfileLogin = await request(app).post('/api/auth/login').send({
      email: 'guest1@example.com',
      password: 'Password123!',
    });
    assert.equal(postProfileLogin.status, 200);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'guest1@example.com');
  });

  it('Listings: enforces host role, creates, updates, searches, filters, and sorts', async () => {
    const guestCreate = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        title: 'Unauthorized Listing',
        description: 'Guests should not be allowed to create listings.',
        propertyType: 'Apartment',
        location: 'Paris, France',
        address: '10 Rue Test',
        coordinates: { lat: 48.85, lng: 2.35 },
        pricePerNight: 100,
        images: [{ url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688' }],
        maxGuests: 2,
        bedrooms: 1,
        bathrooms: 1,
      });
    assert.equal(guestCreate.status, 403);

    const createRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        title: 'Oceanfront Villa in Malibu',
        description: 'Spacious architectural residence overlooking the Pacific ocean with pool.',
        propertyType: 'Villa',
        location: 'Malibu, California',
        address: '100 Coast Hwy, Malibu, CA',
        coordinates: { lat: 34.03, lng: -118.68 },
        pricePerNight: 300,
        images: [{ url: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811' }],
        amenities: ['WiFi', 'Pool', 'Ocean View'],
        maxGuests: 6,
        bedrooms: 3,
        bathrooms: 3,
        instantBook: true,
      });
    assert.equal(createRes.status, 201);
    listingId = createRes.body.listing._id;

    const createReqListing = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        title: 'Quiet Alpine Cabin Retreat',
        description: 'Warm cedar cabin nestled among tall pine trees with wood stove.',
        propertyType: 'Cabin',
        location: 'Aspen, Colorado',
        address: '45 Pine Rd, Aspen, CO',
        coordinates: { lat: 39.19, lng: -106.81 },
        pricePerNight: 180,
        images: [{ url: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233' }],
        amenities: ['WiFi', 'Fireplace'],
        maxGuests: 4,
        bedrooms: 2,
        bathrooms: 1,
        instantBook: false,
      });
    assert.equal(createReqListing.status, 201);
    requestListingId = createReqListing.body.listing._id;

    // Non-owner host cannot update
    const forbiddenUpdate = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${host2Token}`)
      .send({ pricePerNight: 999 });
    assert.equal(forbiddenUpdate.status, 403);

    // Owner host updates price
    const ownerUpdate = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ pricePerNight: 250 });
    assert.equal(ownerUpdate.status, 200);
    assert.equal(ownerUpdate.body.listing.pricePerNight, 250);

    // Search & filters
    const searchMalibu = await request(app).get('/api/listings?search=Malibu');
    assert.equal(searchMalibu.status, 200);
    assert.equal(searchMalibu.body.listings.length, 1);

    const filterPrice = await request(app).get('/api/listings?minPrice=200&maxPrice=300&amenities=WiFi,Pool');
    assert.equal(filterPrice.status, 200);
    assert.equal(filterPrice.body.listings.length, 1);
    assert.equal(filterPrice.body.listings[0]._id, listingId);

    const sortAsc = await request(app).get('/api/listings?sort=price_asc');
    assert.equal(sortAsc.status, 200);
    assert.equal(sortAsc.body.listings[0].pricePerNight, 180);
  });

  it('Bookings: calculates price, prevents overlaps & concurrent double bookings, supports cancellation', async () => {
    const checkIn = futureDate(10);
    const checkOut = futureDate(14); // 4 nights * $250 = $1000

    const availRes = await request(app).get(
      `/api/bookings/availability/${listingId}?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`
    );
    assert.equal(availRes.status, 200);
    assert.equal(availRes.body.available, true);
    assert.equal(availRes.body.nights, 4);
    assert.equal(availRes.body.totalPrice, 1000);

    // Invalid date order
    const badDateRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ listingId, checkIn: checkOut, checkOut: checkIn, guests: 2 });
    assert.equal(badDateRes.status, 400);

    // Exceed maxGuests
    const tooManyGuests = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ listingId, checkIn, checkOut, guests: 10 });
    assert.equal(tooManyGuests.status, 400);

    // Create valid booking
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ listingId, checkIn, checkOut, guests: 2 });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.body.booking.status, 'Confirmed');
    assert.equal(bookRes.body.booking.totalPrice, 1000);
    const createdBookingId = bookRes.body.booking._id;

    // Overlapping booking rejected (409)
    const overlapRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({
        listingId,
        checkIn: futureDate(12),
        checkOut: futureDate(16),
        guests: 2,
      });
    assert.equal(overlapRes.status, 409);

    // Back-to-back check-in on existing checkOut is allowed
    const backToBackRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({
        listingId,
        checkIn: futureDate(14),
        checkOut: futureDate(17),
        guests: 2,
      });
    assert.equal(backToBackRes.status, 201);

    // Concurrent simultaneous double-booking safeguard test
    const [race1, race2] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
          listingId,
          checkIn: futureDate(30),
          checkOut: futureDate(33),
          guests: 2,
        }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guest2Token}`)
        .send({
          listingId,
          checkIn: futureDate(30),
          checkOut: futureDate(33),
          guests: 2,
        }),
    ]);
    const statuses = [race1.status, race2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    // Cancel first booking & verify dates reopen
    const cancelRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/cancel`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ reason: 'Plans changed' });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.booking.status, 'Cancelled');

    const recheckAvail = await request(app).get(
      `/api/bookings/availability/${listingId}?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`
    );
    assert.equal(recheckAvail.body.available, true);

    // Pending booking flow (instantBook: false) -> Host confirms
    const pendingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        listingId: requestListingId,
        checkIn: futureDate(20),
        checkOut: futureDate(22),
        guests: 2,
      });
    assert.equal(pendingRes.status, 201);
    assert.equal(pendingRes.body.booking.status, 'Pending');

    const confirmRes = await request(app)
      .patch(`/api/bookings/${pendingRes.body.booking._id}/status`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ status: 'Confirmed' });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.booking.status, 'Confirmed');
  });

  it('Reviews: validates eligibility, sanitizes text, uploads multiple images, edits/deletes, and recalculates listing rating', async () => {
    // Future uncompleted booking cannot be reviewed
    const futureBooking = await Booking.create({
      guestId,
      listingId,
      checkIn: new Date(Date.now() + 60 * 86400000),
      checkOut: new Date(Date.now() + 62 * 86400000),
      guests: 2,
      nights: 2,
      pricePerNight: 250,
      totalPrice: 500,
      status: 'Confirmed',
    });

    const futureReviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: futureBooking._id,
        rating: 5,
        comment: 'Trying to review a stay before check-out.',
      });
    assert.equal(futureReviewRes.status, 400);

    // Eligibility check before completed stay is false
    const preElig = await request(app)
      .get(`/api/reviews/eligibility/${listingId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(preElig.status, 200);
    assert.equal(preElig.body.eligible, false);

    // Seed two completed past stays (guest1 and guest2)
    const pastBooking = await Booking.create({
      guestId,
      listingId,
      checkIn: new Date(Date.now() - 8 * 86400000),
      checkOut: new Date(Date.now() - 5 * 86400000),
      guests: 2,
      nights: 3,
      pricePerNight: 250,
      totalPrice: 750,
      status: 'Confirmed',
    });

    const guest2User = await User.findOne({ email: 'guest2@example.com' });
    const pastBooking2 = await Booking.create({
      guestId: guest2User._id,
      listingId,
      checkIn: new Date(Date.now() - 15 * 86400000),
      checkOut: new Date(Date.now() - 12 * 86400000),
      guests: 2,
      nights: 3,
      pricePerNight: 250,
      totalPrice: 750,
      status: 'Confirmed',
    });

    // Eligibility check now returns true with pastBooking
    const eligRes = await request(app)
      .get(`/api/reviews/eligibility/${listingId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(eligRes.status, 200);
    assert.equal(eligRes.body.eligible, true);
    assert.equal(eligRes.body.eligibleBookings.length, 1);

    // Another user cannot review guest's booking
    const wrongUserReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({
        bookingId: pastBooking._id,
        rating: 4,
        comment: 'Trying to review someone else booking.',
      });
    assert.equal(wrongUserReview.status, 403);

    // Upload multiple images for review
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const multiUploadRes = await request(app)
      .post('/api/uploads/images?scope=reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .attach('images', png1x1, { filename: 'rev1.png', contentType: 'image/png' })
      .attach('images', png1x1, { filename: 'rev2.png', contentType: 'image/png' });
    assert.equal(multiUploadRes.status, 201);
    assert.equal(multiUploadRes.body.images.length, 2);

    // Guest submits valid review with HTML tags (sanitized) & 2 images
    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: pastBooking._id,
        rating: 5,
        comment: '<script>alert(1)</script>Incredible ocean sunset views and spotless space!',
        images: multiUploadRes.body.images,
      });
    assert.equal(reviewRes.status, 201);
    assert.equal(reviewRes.body.review.images.length, 2);
    assert.ok(!reviewRes.body.review.comment.includes('<script>'));
    const review1Id = reviewRes.body.review._id;

    // Eligibility becomes false after reviewing
    const postElig = await request(app)
      .get(`/api/reviews/eligibility/${listingId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(postElig.body.eligible, false);

    // Duplicate review rejected
    const dupReviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: pastBooking._id,
        rating: 4,
        comment: 'Second review should be rejected.',
      });
    assert.equal(dupReviewRes.status, 409);

    // Second guest submits rating 3 -> averageRating should become (5 + 3) / 2 = 4
    const review2Res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({
        bookingId: pastBooking2._id,
        rating: 3,
        comment: 'Lovely location though check-in took a bit longer.',
      });
    assert.equal(review2Res.status, 201);
    const review2Id = review2Res.body.review._id;

    let listingRes = await request(app).get(`/api/listings/${listingId}`);
    assert.equal(listingRes.body.listing.averageRating, 4);
    assert.equal(listingRes.body.listing.reviewCount, 2);

    // Unauthorized edit/delete by another user rejected (403)
    const unauthEdit = await request(app)
      .put(`/api/reviews/${review1Id}`)
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({ rating: 1, comment: 'Tampering with someone else review.' });
    assert.equal(unauthEdit.status, 403);

    const unauthDelete = await request(app)
      .delete(`/api/reviews/${review1Id}`)
      .set('Authorization', `Bearer ${guest2Token}`);
    assert.equal(unauthDelete.status, 403);

    // Owner edits review: changes rating 5 -> 4 and removes 1 uploaded image
    const editRes = await request(app)
      .put(`/api/reviews/${review1Id}`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        rating: 4,
        comment: 'Updated review: very comfortable stay with stunning views.',
        images: [multiUploadRes.body.images[0]],
      });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.review.rating, 4);
    assert.equal(editRes.body.review.images.length, 1);

    // Average rating recalculated to (4 + 3) / 2 = 3.5
    listingRes = await request(app).get(`/api/listings/${listingId}`);
    assert.equal(listingRes.body.listing.averageRating, 3.5);
    assert.equal(listingRes.body.listing.reviewCount, 2);

    // Delete second review -> averageRating recalculates to 4, reviewCount 1
    const delRes = await request(app)
      .delete(`/api/reviews/${review2Id}`)
      .set('Authorization', `Bearer ${guest2Token}`);
    assert.equal(delRes.status, 200);

    listingRes = await request(app).get(`/api/listings/${listingId}`);
    assert.equal(listingRes.body.listing.averageRating, 4);
    assert.equal(listingRes.body.listing.reviewCount, 1);

    // Clean up test uploaded files and future test booking
    for (const img of multiUploadRes.body.images) {
      await fs.unlink(path.resolve(__dirname, '../uploads', img.publicId)).catch(() => {});
    }
    await Booking.deleteOne({ _id: futureBooking._id });
  });

  it('Listings: blocks deletion when active future bookings exist, allows deletion after cancellation', async () => {
    const blockedDelete = await request(app)
      .delete(`/api/listings/${requestListingId}`)
      .set('Authorization', `Bearer ${hostToken}`);
    assert.equal(blockedDelete.status, 409);

    const hostBookings = await request(app)
      .get('/api/bookings/host-bookings')
      .set('Authorization', `Bearer ${hostToken}`);
    const activeOnRequest = hostBookings.body.bookings.find(
      (b) => b.listingId._id === requestListingId && b.status !== 'Cancelled'
    );

    await request(app)
      .patch(`/api/bookings/${activeOnRequest._id}/cancel`)
      .set('Authorization', `Bearer ${hostToken}`);

    const cleanDelete = await request(app)
      .delete(`/api/listings/${requestListingId}`)
      .set('Authorization', `Bearer ${hostToken}`);
    assert.equal(cleanDelete.status, 200);
  });

  it('Mock Payments: handles failed payment, successful confirmation, security checks, and duplicate prevention', async () => {
    // Create a booking awaiting simulated checkout payment
    const checkoutBookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        listingId,
        checkIn: futureDate(40),
        checkOut: futureDate(43),
        guests: 2,
        paymentMode: 'mock_checkout',
        awaitingPayment: true,
      });
    assert.equal(checkoutBookingRes.status, 201);
    assert.equal(checkoutBookingRes.body.booking.status, 'Pending');
    assert.equal(checkoutBookingRes.body.booking.paymentStatus, 'Unpaid');
    const checkoutBookingId = checkoutBookingRes.body.booking._id;
    const expectedTotal = checkoutBookingRes.body.booking.totalPrice;

    // Host cannot confirm unpaid mock_checkout booking
    const hostUnpaidConfirm = await request(app)
      .patch(`/api/bookings/${checkoutBookingId}/status`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ status: 'Confirmed' });
    assert.equal(hostUnpaidConfirm.status, 400);

    // Another user cannot pay for guest's booking
    const nonOwnerPay = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guest2Token}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'card_simulation',
        outcome: 'success',
      });
    assert.equal(nonOwnerPay.status, 403);

    // Reject real card/CVV/UPI PIN fields
    const forbiddenFieldsPay = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'card_simulation',
        cardNumber: '4242424242424242',
        cvv: '123',
      });
    assert.equal(forbiddenFieldsPay.status, 400);

    // Reject tampered frontend amount
    const tamperedAmountPay = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'card_simulation',
        outcome: 'success',
        amount: 1,
      });
    assert.equal(tamperedAmountPay.status, 400);

    // 1. Simulated Failed Payment (UPI Simulation)
    const failedPayRes = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'upi_simulation',
        outcome: 'failed',
        amount: expectedTotal,
      });
    assert.equal(failedPayRes.status, 402);
    assert.equal(failedPayRes.body.success, false);
    assert.equal(failedPayRes.body.payment.status, 'Failed');
    assert.ok(failedPayRes.body.payment.transactionId.startsWith('MOCK-TXN-'));
    assert.equal(failedPayRes.body.booking.paymentStatus, 'Failed');
    assert.equal(failedPayRes.body.booking.status, 'Pending');

    // 2. Simulated Successful Payment (Card Simulation) after retry
    const successPayRes = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'card_simulation',
        outcome: 'success',
        amount: expectedTotal,
      });
    assert.equal(successPayRes.status, 201);
    assert.equal(successPayRes.body.success, true);
    assert.equal(successPayRes.body.payment.status, 'Paid');
    assert.equal(successPayRes.body.payment.amount, expectedTotal);
    assert.ok(successPayRes.body.payment.transactionId.startsWith('MOCK-TXN-'));
    assert.ok(successPayRes.body.payment.paidAt);
    assert.equal(successPayRes.body.booking.paymentStatus, 'Paid');
    assert.equal(successPayRes.body.booking.status, 'Confirmed');

    // 3. Duplicate payment on same booking rejected (409)
    const dupPayRes = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: checkoutBookingId,
        paymentMethod: 'card_simulation',
        outcome: 'success',
        amount: expectedTotal,
      });
    assert.equal(dupPayRes.status, 409);

    // 4. Concurrent duplicate payment race test on a fresh pending booking
    const raceBookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        listingId,
        checkIn: futureDate(50),
        checkOut: futureDate(52),
        guests: 2,
        paymentMode: 'mock_checkout',
        awaitingPayment: true,
      });
    const raceBookingId = raceBookingRes.body.booking._id;

    const [p1, p2] = await Promise.all([
      request(app)
        .post('/api/payments/mock')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
          bookingId: raceBookingId,
          paymentMethod: 'card_simulation',
          outcome: 'success',
        }),
      request(app)
        .post('/api/payments/mock')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
          bookingId: raceBookingId,
          paymentMethod: 'upi_simulation',
          outcome: 'success',
        }),
    ]);
    assert.deepEqual([p1.status, p2.status].sort(), [201, 409]);

    // Payment history endpoint returns both Failed + Paid records for first booking
    const historyRes = await request(app)
      .get(`/api/payments/booking/${checkoutBookingId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.payments.length, 2);
  });

  it('Dev Simulation: enforces Pending/Confirmed/Completed review rules and disables dev-complete in production', async () => {
    // 1. Create a Pending booking (awaiting simulated checkout)
    const pendingBookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        listingId,
        checkIn: futureDate(70),
        checkOut: futureDate(72),
        guests: 2,
        paymentMode: 'mock_checkout',
        awaitingPayment: true,
      });
    assert.equal(pendingBookRes.status, 201);
    assert.equal(pendingBookRes.body.booking.status, 'Pending');
    const simBookingId = pendingBookRes.body.booking._id;

    // Pending booking cannot submit a review (400) and cannot be dev-completed (400)
    const pendingReviewAttempt = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: simBookingId,
        rating: 5,
        comment: 'Pending booking should not allow review.',
      });
    assert.equal(pendingReviewAttempt.status, 400);

    const pendingDevComplete = await request(app)
      .patch(`/api/bookings/${simBookingId}/dev-complete`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(pendingDevComplete.status, 400);

    // 2. Complete mock payment -> booking becomes Confirmed (with future checkOut)
    const payRes = await request(app)
      .post('/api/payments/mock')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: simBookingId,
        paymentMethod: 'card_simulation',
        outcome: 'success',
      });
    assert.equal(payRes.status, 201);
    assert.equal(payRes.body.booking.status, 'Confirmed');

    // Confirmed future booking still cannot submit a review (400)
    const confirmedFutureReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: simBookingId,
        rating: 5,
        comment: 'Confirmed future booking should not allow review yet.',
      });
    assert.equal(confirmedFutureReview.status, 400);

    // 3. Verify dev-complete is blocked when NODE_ENV === 'production'
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prodBlocked = await request(app)
      .patch(`/api/bookings/${simBookingId}/dev-complete`)
      .set('Authorization', `Bearer ${guestToken}`);
    process.env.NODE_ENV = prevEnv;
    assert.equal(prodBlocked.status, 403);

    // 4. Simulate completed stay in development/test mode
    const devCompleteRes = await request(app)
      .patch(`/api/bookings/${simBookingId}/dev-complete`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(devCompleteRes.status, 200);
    assert.equal(devCompleteRes.body.simulated, true);
    assert.ok(new Date(devCompleteRes.body.booking.checkOut) <= new Date());

    // 5. Upload review image and submit review on the newly completed booking
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const imgUpload = await request(app)
      .post('/api/uploads/images?scope=reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .attach('images', png1x1, { filename: 'stay.png', contentType: 'image/png' });
    assert.equal(imgUpload.status, 201);

    const completedReviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: simBookingId,
        rating: 5,
        comment: 'Simulated completed stay verified end-to-end!',
        images: imgUpload.body.images,
      });
    assert.equal(completedReviewRes.status, 201);
    assert.equal(completedReviewRes.body.review.images.length, 1);

    // 6. Duplicate review on same booking rejected (409)
    const dupCompletedReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: simBookingId,
        rating: 4,
        comment: 'Duplicate review must be rejected.',
      });
    assert.equal(dupCompletedReview.status, 409);

    // 7. Average listing rating recalculated accurately (previous 4 + new 5 => 4.5 across 2 reviews)
    const updatedListing = await request(app).get(`/api/listings/${listingId}`);
    assert.equal(updatedListing.body.listing.reviewCount, 2);
    assert.equal(updatedListing.body.listing.averageRating, 4.5);

    await fs
      .unlink(path.resolve(__dirname, '../uploads', imgUpload.body.images[0].publicId))
      .catch(() => {});
  });

  it('Uploads: accepts single and multiple images and enforces Multer validation/auth', async () => {
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const createdFiles = [];
    const trackFiles = (res) => {
      for (const img of res.body?.images || []) {
        if (img?.publicId) createdFiles.push(img.publicId);
      }
    };

    try {
      // 1. Single-image upload via local fallback + static serving check
      const singleRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', png1x1, { filename: 'test.png', contentType: 'image/png' });
      trackFiles(singleRes);
      assert.equal(singleRes.status, 201);
      assert.equal(singleRes.body.provider, 'local');
      assert.equal(singleRes.body.images.length, 1);
      assert.ok(singleRes.body.images[0].url.includes('/uploads/'));

      const staticRes = await request(app).get(
        `/uploads/${singleRes.body.images[0].publicId}`
      );
      assert.equal(staticRes.status, 200);

      // 2. Multiple-image upload (within 8-file limit)
      const multiRes = await request(app)
        .post('/api/uploads/images?scope=listings')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', png1x1, { filename: 'one.png', contentType: 'image/png' })
        .attach('images', png1x1, { filename: 'two.jpg', contentType: 'image/jpeg' })
        .attach('images', png1x1, { filename: 'three.webp', contentType: 'image/webp' });
      trackFiles(multiRes);
      assert.equal(multiRes.status, 201);
      assert.equal(multiRes.body.images.length, 3);
      assert.ok(multiRes.body.images[0].publicId.endsWith('.png'));
      assert.ok(multiRes.body.images[1].publicId.endsWith('.jpg'));
      assert.ok(multiRes.body.images[2].publicId.endsWith('.webp'));

      // 3. Unsupported MIME type -> 400
      const badMimeRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', Buffer.from('not an image'), {
          filename: 'note.txt',
          contentType: 'text/plain',
        });
      trackFiles(badMimeRes);
      assert.equal(badMimeRes.status, 400);
      assert.equal(badMimeRes.body.success, false);
      assert.match(badMimeRes.body.message, /JPEG, PNG, WebP, and AVIF/i);

      // 4. File exceeding 4 MB -> 400
      const oversizedBuffer = Buffer.alloc(4 * 1024 * 1024 + 1, 0);
      const bigFileRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', oversizedBuffer, {
          filename: 'huge.png',
          contentType: 'image/png',
        });
      trackFiles(bigFileRes);
      assert.equal(bigFileRes.status, 400);
      assert.equal(bigFileRes.body.success, false);
      assert.match(bigFileRes.body.message, /4MB size limit/i);

      // 4b. Combined multi-file request exceeding 4.4 MB request-body cap -> 400
      const twoPointFiveMb = Buffer.alloc(Math.floor(2.5 * 1024 * 1024), 0);
      const combinedTooLargeRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', twoPointFiveMb, {
          filename: 'part1.png',
          contentType: 'image/png',
        })
        .attach('images', twoPointFiveMb, {
          filename: 'part2.png',
          contentType: 'image/png',
        });
      trackFiles(combinedTooLargeRes);
      assert.equal(combinedTooLargeRes.status, 400);
      assert.equal(combinedTooLargeRes.body.success, false);
      assert.match(combinedTooLargeRes.body.message, /4MB/i);

      // 4c. Chunked multipart request WITHOUT Content-Length exceeding 4.4 MB -> 400 mid-stream
      const chunkedServer = http.createServer(app);
      await new Promise((resolve) => chunkedServer.listen(0, '127.0.0.1', resolve));
      try {
        const { port } = chunkedServer.address();
        const boundary = '----StayScapeChunkedBoundary';
        const chunkedRes = await new Promise((resolve, reject) => {
          const req = http.request(
            {
              hostname: '127.0.0.1',
              port,
              path: '/api/uploads/images',
              method: 'POST',
              headers: {
                Authorization: `Bearer ${hostToken}`,
                'Content-Type': `multipart/form-data; boundary=${boundary}`,
                'Transfer-Encoding': 'chunked',
              },
            },
            (res) => {
              const chunks = [];
              res.on('data', (c) => chunks.push(c));
              res.on('end', () => {
                resolve({
                  status: res.statusCode,
                  body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
                });
              });
            }
          );
          req.on('error', reject);
          const partHeader = (name) =>
            `--${boundary}\r\nContent-Disposition: form-data; name="images"; filename="${name}"\r\nContent-Type: image/png\r\n\r\n`;
          req.write(partHeader('chunk1.png'));
          req.write(twoPointFiveMb);
          req.write('\r\n');
          req.write(partHeader('chunk2.png'));
          req.write(twoPointFiveMb);
          req.end(`\r\n--${boundary}--\r\n`);
        });
        assert.equal(chunkedRes.status, 400);
        assert.equal(chunkedRes.body.success, false);
        assert.match(chunkedRes.body.message, /4MB/i);
      } finally {
        await new Promise((resolve) => chunkedServer.close(resolve));
      }

      // 4d. Oversized non-file multipart field -> 400
      const oversizedFieldRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .field('notes', 'x'.repeat(70 * 1024))
        .attach('images', png1x1, { filename: 'ok.png', contentType: 'image/png' });
      trackFiles(oversizedFieldRes);
      assert.equal(oversizedFieldRes.status, 400);
      assert.equal(oversizedFieldRes.body.success, false);

      // 4e. Sequential single-image uploads -> 201 each with distinct files
      const seq1 = await request(app)
        .post('/api/uploads/images?scope=listings')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', png1x1, { filename: 'seq1.png', contentType: 'image/png' });
      trackFiles(seq1);
      const seq2 = await request(app)
        .post('/api/uploads/images?scope=listings')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', png1x1, { filename: 'seq2.jpg', contentType: 'image/jpeg' });
      trackFiles(seq2);
      assert.equal(seq1.status, 201);
      assert.equal(seq2.status, 201);
      assert.notEqual(seq1.body.images[0].publicId, seq2.body.images[0].publicId);

      // 5. More than 8 files -> 400
      let tooManyReq = request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`);
      for (let i = 0; i < 9; i += 1) {
        tooManyReq = tooManyReq.attach('images', png1x1, {
          filename: `img-${i}.png`,
          contentType: 'image/png',
        });
      }
      const tooManyRes = await tooManyReq;
      trackFiles(tooManyRes);
      assert.equal(tooManyRes.status, 400);
      assert.equal(tooManyRes.body.success, false);

      // 6. Unexpected multipart field name -> 400
      const wrongFieldRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('avatar', png1x1, {
          filename: 'wrong-field.png',
          contentType: 'image/png',
        });
      trackFiles(wrongFieldRes);
      assert.equal(wrongFieldRes.status, 400);
      assert.equal(wrongFieldRes.body.success, false);

      // 7. Empty upload (multipart request with no files) -> 400
      const emptyRes = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .field('scope', 'listings');
      trackFiles(emptyRes);
      assert.equal(emptyRes.status, 400);
      assert.equal(emptyRes.body.success, false);
      assert.match(emptyRes.body.message, /at least one image/i);

      // 8. Unauthenticated upload -> 401
      const unauthRes = await request(app)
        .post('/api/uploads/images')
        .attach('images', png1x1, {
          filename: 'unauth.png',
          contentType: 'image/png',
        });
      trackFiles(unauthRes);
      assert.equal(unauthRes.status, 401);
      assert.equal(unauthRes.body.success, false);
    } finally {
      await Promise.all(
        createdFiles.map((filename) =>
          fs.unlink(path.resolve(__dirname, '../uploads', filename)).catch(() => {})
        )
      );
    }
  });

  it('Uploads (Vercel): skips /uploads static route and rejects local fallback cleanly when Cloudinary is unavailable', async () => {
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const prevVercel = process.env.VERCEL;
    const uploadsDir = path.resolve(__dirname, '../uploads');
    const beforeFiles = new Set(await fs.readdir(uploadsDir));

    try {
      process.env.VERCEL = '1';
      const vercelApp = createApp();

      const uploadRes = await request(vercelApp)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${hostToken}`)
        .attach('images', png1x1, { filename: 'test.png', contentType: 'image/png' });

      assert.equal(uploadRes.status, 503);
      assert.equal(uploadRes.body.success, false);
      assert.match(uploadRes.body.message, /Image upload service is unavailable/i);
      assert.doesNotMatch(uploadRes.body.message, /uploads|cloudinary_|\/|\\/i);

      const staticRes = await request(vercelApp).get('/uploads/nonexistent.png');
      assert.equal(staticRes.status, 404);

      const afterFiles = await fs.readdir(uploadsDir);
      assert.deepEqual(afterFiles.filter((f) => !beforeFiles.has(f)), []);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
    }
  });

  it('Seed & Meta: populates 10 listings and returns popular destinations', async () => {
    const seeded = await seedDatabase({ clearExisting: true });
    assert.equal(seeded.listingsCount, 10);

    const metaRes = await request(app).get('/api/listings/meta');
    assert.equal(metaRes.status, 200);
    assert.ok(metaRes.body.popularDestinations.length >= 5);

    const demoLogin = await request(app).post('/api/auth/login').send({
      email: 'guest@stayscape.dev',
      password: 'Password123!',
    });
    assert.equal(demoLogin.status, 200);
  });

  it('Vercel Serverless Handler: preserves /api paths, reuses cached app/DB, and does not bind a port', async () => {
    const handlerSource = await fs.readFile(
      path.resolve(__dirname, '../api/index.js'),
      'utf8'
    );
    assert.doesNotMatch(handlerSource, /\.listen\s*\(/);

    const vercelConfigRaw = await fs.readFile(
      path.resolve(__dirname, '../vercel.json'),
      'utf8'
    );
    const vercelConfig = JSON.parse(vercelConfigRaw);
    assert.deepEqual(vercelConfig.rewrites, [
      { source: '/(.*)', destination: '/api/index.js' },
    ]);

    const healthRes = await request(vercelHandler).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.success, true);
    assert.equal(healthRes.body.database, 'connected');

    const listingsRes = await request(vercelHandler).get('/api/listings');
    assert.equal(listingsRes.status, 200);
    assert.ok(Array.isArray(listingsRes.body.listings));

    const protectedRes = await request(vercelHandler).get('/api/auth/me');
    assert.equal(protectedRes.status, 401);

    const bookingsRes = await request(vercelHandler).get('/api/bookings/my-bookings');
    assert.equal(bookingsRes.status, 401);

    const notFoundRes = await request(vercelHandler).get('/api/nonexistent-route');
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.success, false);
  });

  it('Rate Limiting: excludes /api/health, enforces strict endpoint limits, and retains global /api limiter', async () => {
    // 1. /api/health is excluded from the global /api limiter while unrelated /api routes consume it
    const globalTestApp = createApp({ rateLimits: { apiMax: 2 } });

    const health1 = await request(globalTestApp).get('/api/health');
    const health2 = await request(globalTestApp).get('/api/health');
    const health3 = await request(globalTestApp).get('/api/health');
    assert.equal(health1.status, 200);
    assert.equal(health2.status, 200);
    assert.equal(health3.status, 200);
    assert.equal(health1.headers['ratelimit-limit'], undefined);

    const listing1 = await request(globalTestApp).get('/api/listings/meta');
    assert.equal(listing1.status, 200);
    assert.equal(listing1.headers['ratelimit-limit'], '2');
    assert.equal(listing1.headers['ratelimit-remaining'], '1');

    // Health checks still do not consume remaining global quota
    const health4 = await request(globalTestApp).get('/api/health');
    assert.equal(health4.status, 200);

    const listing2 = await request(globalTestApp).get('/api/listings/meta');
    assert.equal(listing2.status, 200);
    assert.equal(listing2.headers['ratelimit-remaining'], '0');

    const listingBlocked = await request(globalTestApp).get('/api/listings/meta');
    assert.equal(listingBlocked.status, 429);
    assert.equal(listingBlocked.body.success, false);
    assert.match(listingBlocked.body.message, /too many requests/i);

    // Exhausted global limiter still leaves /api/health accessible
    const healthAfterBlock = await request(globalTestApp).get('/api/health');
    assert.equal(healthAfterBlock.status, 200);

    // 2. Strict default limits on sensitive routes + unrelated routes unaffected
    const seededHostLogin = await request(app).post('/api/auth/login').send({
      email: 'host@stayscape.dev',
      password: 'Password123!',
    });
    assert.equal(seededHostLogin.status, 200);
    const activeHostToken = seededHostLogin.body.token;

    const strictApp = createApp();

    // Login limiter (default 15 / 15m)
    for (let i = 0; i < 15; i += 1) {
      const res = await request(strictApp).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'wrong',
      });
      assert.equal(res.status, 401);
      assert.equal(res.headers['ratelimit-limit'], '15');
    }
    const loginBlocked = await request(strictApp).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: 'wrong',
    });
    assert.equal(loginBlocked.status, 429);
    assert.equal(loginBlocked.body.success, false);
    assert.equal(loginBlocked.headers['x-ratelimit-limit'], undefined);
    assert.match(loginBlocked.body.message, /login/i);

    // Unrelated route retains global quota even after login hits 429
    const metaStillOk = await request(strictApp).get('/api/listings/meta');
    assert.equal(metaStillOk.status, 200);

    // Register limiter (default 10 / 15m)
    for (let i = 0; i < 10; i += 1) {
      const res = await request(strictApp).post('/api/auth/register').send({
        name: 'Bad',
        email: 'guest@stayscape.dev',
      });
      assert.equal(res.status, 400);
      assert.equal(res.headers['ratelimit-limit'], '10');
    }
    const registerBlocked = await request(strictApp).post('/api/auth/register').send({
      name: 'Bad',
      email: 'guest@stayscape.dev',
    });
    assert.equal(registerBlocked.status, 429);
    assert.equal(registerBlocked.body.success, false);
    assert.match(registerBlocked.body.message, /registration/i);

    // Payment limiter (default 20 / 15m)
    for (let i = 0; i < 20; i += 1) {
      const res = await request(strictApp).post('/api/payments/mock').send({});
      assert.equal(res.status, 401);
      assert.equal(res.headers['ratelimit-limit'], '20');
    }
    const paymentBlocked = await request(strictApp).post('/api/payments/mock').send({});
    assert.equal(paymentBlocked.status, 429);
    assert.equal(paymentBlocked.body.success, false);
    assert.match(paymentBlocked.body.message, /payment/i);

    // Upload limiter (default 60 / 15m; sequential valid uploads succeed comfortably)
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const createdFiles = [];
    try {
      for (let i = 0; i < 8; i += 1) {
        const upRes = await request(strictApp)
          .post('/api/uploads/images')
          .set('Authorization', `Bearer ${activeHostToken}`)
          .attach('images', png1x1, { filename: `batch-${i}.png`, contentType: 'image/png' });
        assert.equal(upRes.status, 201);
        assert.equal(upRes.headers['ratelimit-limit'], '60');
        for (const img of upRes.body?.images || []) {
          if (img?.publicId) createdFiles.push(img.publicId);
        }
      }
      for (let i = 8; i < 60; i += 1) {
        const res = await request(strictApp).post('/api/uploads/images');
        assert.equal(res.status, 401);
      }
      const uploadBlocked = await request(strictApp).post('/api/uploads/images');
      assert.equal(uploadBlocked.status, 429);
      assert.equal(uploadBlocked.body.success, false);
      assert.match(uploadBlocked.body.message, /upload/i);
    } finally {
      await Promise.all(
        createdFiles.map((filename) =>
          fs.unlink(path.resolve(__dirname, '../uploads', filename)).catch(() => {})
        )
      );
    }
  });
});
