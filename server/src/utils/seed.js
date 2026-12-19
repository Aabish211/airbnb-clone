import { connectDB, disconnectDB } from '../config/db.js';
import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';

export const seedDatabase = async ({ clearExisting = true } = {}) => {
  if (clearExisting) {
    await Promise.all([
      Review.deleteMany({}),
      Booking.deleteMany({}),
      Listing.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const host1 = await User.create({
    name: 'Elena Vance',
    email: 'host@stayscape.dev',
    password: 'Password123!',
    role: 'host',
    bio: 'Architectural designer and Superhost curating serene coastal & mountain retreats.',
    phone: '+1 (415) 555-0142',
    profilePicture:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
  });

  const host2 = await User.create({
    name: 'Marcus Sterling',
    email: 'marcus@stayscape.dev',
    password: 'Password123!',
    role: 'host',
    bio: 'Boutique hospitality founder sharing unique urban lofts and heritage villas.',
    phone: '+1 (212) 555-0198',
    profilePicture:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  });

  const guest = await User.create({
    name: 'Aarav Mehta',
    email: 'guest@stayscape.dev',
    password: 'Password123!',
    role: 'guest',
    bio: 'Product engineer and slow-travel enthusiast.',
    phone: '+91 98201 55410',
    profilePicture:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  });

  const sampleListings = [
    {
      title: 'Cliffside Glass Villa Overlooking the Pacific',
      description:
        'Perched above the Malibu coastline, this architectural glass residence pairs floor-to-ceiling ocean panoramas with an infinity plunge pool, cedar sauna, and private sunset terrace. Ideal for restorative coastal escapes.',
      propertyType: 'Villa',
      location: 'Malibu, California',
      address: '24180 Pacific Coast Hwy, Malibu, CA 90265',
      coordinates: { lat: 34.0356, lng: -118.6894 },
      pricePerNight: 485,
      images: [
        { url: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Pool', 'Ocean View', 'Kitchen', 'Air Conditioning', 'Free Parking', 'Hot Tub'],
      maxGuests: 6,
      bedrooms: 3,
      bathrooms: 3.5,
      hostId: host1._id,
      isFeatured: true,
      instantBook: true,
    },
    {
      title: 'A-Frame Timber Cabin in Whispering Pines',
      description:
        'Handcrafted Nordic-inspired A-frame tucked among towering Douglas firs near Lake Tahoe. Features a cast-iron wood stove, heated slate floors, outdoor cedar soaking tub, and high-speed fiber Wi-Fi for remote work.',
      propertyType: 'Cabin',
      location: 'Lake Tahoe, California',
      address: '782 Pinecrest Trail, South Lake Tahoe, CA 96150',
      coordinates: { lat: 38.9399, lng: -119.9772 },
      pricePerNight: 245,
      images: [
        { url: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Fireplace', 'Hot Tub', 'Kitchen', 'Free Parking', 'Workspace', 'Pet Friendly'],
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      hostId: host1._id,
      isFeatured: true,
      instantBook: true,
    },
    {
      title: 'Sunlit SoHo Designer Loft with Private Terrace',
      description:
        'Expansive cast-iron SoHo loft featuring 14-foot ceilings, curated mid-century furnishings, chef-grade kitchen, and a planted rooftop terrace overlooking downtown Manhattan.',
      propertyType: 'Loft',
      location: 'New York, United States',
      address: '118 Mercer St, New York, NY 10012',
      coordinates: { lat: 40.7243, lng: -74.0001 },
      pricePerNight: 360,
      images: [
        { url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Workspace', 'Washer', 'TV', 'Gym'],
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      hostId: host2._id,
      isFeatured: true,
      instantBook: true,
    },
    {
      title: 'Portuguese Heritage Villa Steps from Anjuna Coast',
      description:
        'Restored 1920s Indo-Portuguese villa surrounded by frangipani gardens and a private lap pool. Enjoy breezy verandas, custom terrazzo baths, and quiet proximity to Goa’s finest cafes and beaches.',
      propertyType: 'Villa',
      location: 'Goa, India',
      address: '44 St. Anthony Praias Rd, Anjuna, Goa 403509',
      coordinates: { lat: 15.5736, lng: 73.7407 },
      pricePerNight: 195,
      images: [
        { url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Pool', 'Air Conditioning', 'Kitchen', 'Free Parking', 'Washer', 'Pet Friendly'],
      maxGuests: 8,
      bedrooms: 4,
      bathrooms: 4,
      hostId: host2._id,
      isFeatured: true,
      instantBook: true,
    },
    {
      title: 'Minimalist Kyoto Machiya Sanctuary',
      description:
        'Thoughtfully renovated wooden townhouse in Higashiyama featuring tatami lounging spaces, a mossy tsubo-niwa courtyard garden, and a deep hinoki cypress soaking tub.',
      propertyType: 'House',
      location: 'Kyoto, Japan',
      address: '312 Shinbashi-dori, Higashiyama Ward, Kyoto',
      coordinates: { lat: 35.0037, lng: 135.7785 },
      pricePerNight: 275,
      images: [
        { url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Air Conditioning', 'Kitchen', 'Washer', 'Workspace'],
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 1.5,
      hostId: host1._id,
      isFeatured: true,
      instantBook: true,
    },
    {
      title: 'Whitewashed Caldera Cave Suite in Oia',
      description:
        'Sculpted into the volcanic cliffs of Santorini with unobstructed Aegean caldera views, private plunge pool, and artisanal cycladic interiors bathed in Mediterranean light.',
      propertyType: 'Boutique Hotel',
      location: 'Santorini, Greece',
      address: 'Nikolaou Nomikou 19, Oia 847 02',
      coordinates: { lat: 36.4618, lng: 25.3753 },
      pricePerNight: 420,
      images: [
        { url: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1602343165117-4f884e315e30?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Pool', 'Ocean View', 'Air Conditioning', 'Hot Tub'],
      maxGuests: 2,
      bedrooms: 1,
      bathrooms: 1,
      hostId: host2._id,
      isFeatured: true,
      instantBook: false,
    },
    {
      title: 'Canopy Bamboo Treehouse above Ubud Rice Terraces',
      description:
        'Sustainable architectural treehouse suspended above lush emerald jungle in Bali. Open-air bamboo living pavilion, private infinity pool, and morning bird chorus.',
      propertyType: 'Treehouse',
      location: 'Bali, Indonesia',
      address: 'Jl. Raya Tegallalang, Ubud, Gianyar 80561',
      coordinates: { lat: -8.4312, lng: 115.2792 },
      pricePerNight: 215,
      images: [
        { url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Pool', 'Air Conditioning', 'Kitchen', 'Workspace'],
      maxGuests: 2,
      bedrooms: 1,
      bathrooms: 1,
      hostId: host1._id,
      isFeatured: false,
      instantBook: true,
    },
    {
      title: 'Parisian Haussmann Apartment near Le Marais',
      description:
        'Classic herringbone oak floors, wrought-iron Juliet balconies, marble fireplace, and sunlit dining room two blocks from Place des Vosges.',
      propertyType: 'Apartment',
      location: 'Paris, France',
      address: '27 Rue des Francs-Bourgeois, 75004 Paris',
      coordinates: { lat: 48.8566, lng: 2.3522 },
      pricePerNight: 290,
      images: [
        { url: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Kitchen', 'Washer', 'TV', 'Workspace', 'Fireplace'],
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 1.5,
      hostId: host2._id,
      isFeatured: false,
      instantBook: true,
    },
    {
      title: 'Oceanfront Driftwood Beach House in Byron Bay',
      description:
        'Direct footpath access to Wategos Beach. Sun-bleached timber decks, outdoor rainfall shower, surfboard rack, and breezy coastal lounge.',
      propertyType: 'Beachfront',
      location: 'Byron Bay, Australia',
      address: '14 Marine Parade, Byron Bay NSW 2481',
      coordinates: { lat: -28.6368, lng: 153.6285 },
      pricePerNight: 340,
      images: [
        { url: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Ocean View', 'Kitchen', 'Free Parking', 'Washer', 'EV Charger'],
      maxGuests: 6,
      bedrooms: 3,
      bathrooms: 2.5,
      hostId: host1._id,
      isFeatured: false,
      instantBook: true,
    },
    {
      title: 'Cotswolds Honey-Stone Country Cottage',
      description:
        '17th-century limestone cottage with exposed oak beams, inglenook fireplace, private wildflower garden, and walking trails right outside the gate.',
      propertyType: 'Cottage',
      location: 'Cotswolds, United Kingdom',
      address: '8 Sheep St, Burford OX18 4LS',
      coordinates: { lat: 51.8075, lng: -1.6373 },
      pricePerNight: 210,
      images: [
        { url: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80' },
      ],
      amenities: ['WiFi', 'Fireplace', 'Kitchen', 'Free Parking', 'Pet Friendly', 'Washer'],
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 1.5,
      hostId: host2._id,
      isFeatured: false,
      instantBook: true,
    },
  ];

  const createdListings = await Listing.insertMany(sampleListings);

  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const utcDayOffset = (days) => {
    const d = new Date(now.getTime() + days * dayMs);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  };

  // Seed 2 past completed stays (1 already reviewed, 1 eligible to be reviewed by demo guest!)
  const pastReviewedBooking = await Booking.create({
    guestId: guest._id,
    listingId: createdListings[0]._id,
    checkIn: utcDayOffset(-20),
    checkOut: utcDayOffset(-16),
    guests: 2,
    nights: 4,
    pricePerNight: createdListings[0].pricePerNight,
    totalPrice: 4 * createdListings[0].pricePerNight,
    status: 'Confirmed',
    paymentMode: 'test_mode',
    paymentStatus: 'Paid',
    paymentMethod: 'card_simulation',
    transactionId: 'MOCK-TXN-SEED-0001',
    paidAt: utcDayOffset(-21),
  });

  await Review.create({
    userId: guest._id,
    listingId: createdListings[0]._id,
    bookingId: pastReviewedBooking._id,
    rating: 5,
    comment:
      'Unforgettable cliffside views and spotless architectural interiors. Check-in was effortless and the sunset terrace exceeded every expectation.',
  });

  // Second completed stay WITHOUT a review yet (so guest can test reviewing from dashboard!)
  await Booking.create({
    guestId: guest._id,
    listingId: createdListings[1]._id,
    checkIn: utcDayOffset(-10),
    checkOut: utcDayOffset(-7),
    guests: 2,
    nights: 3,
    pricePerNight: createdListings[1].pricePerNight,
    totalPrice: 3 * createdListings[1].pricePerNight,
    status: 'Confirmed',
    paymentMode: 'test_mode',
    paymentStatus: 'Paid',
    paymentMethod: 'upi_simulation',
    transactionId: 'MOCK-TXN-SEED-0002',
    paidAt: utcDayOffset(-11),
  });

  // Seed an upcoming confirmed booking
  await Booking.create({
    guestId: guest._id,
    listingId: createdListings[3]._id,
    checkIn: utcDayOffset(14),
    checkOut: utcDayOffset(18),
    guests: 4,
    nights: 4,
    pricePerNight: createdListings[3].pricePerNight,
    totalPrice: 4 * createdListings[3].pricePerNight,
    status: 'Confirmed',
    paymentMode: 'test_mode',
    paymentStatus: 'Paid',
    paymentMethod: 'card_simulation',
    transactionId: 'MOCK-TXN-SEED-0003',
    paidAt: utcDayOffset(-1),
    specialRequests: 'Late evening airport arrival around 9 PM.',
  });

  // Seed a pending booking request on Santorini (instantBook: false)
  await Booking.create({
    guestId: guest._id,
    listingId: createdListings[5]._id,
    checkIn: utcDayOffset(25),
    checkOut: utcDayOffset(28),
    guests: 2,
    nights: 3,
    pricePerNight: createdListings[5].pricePerNight,
    totalPrice: 3 * createdListings[5].pricePerNight,
    status: 'Pending',
    paymentMode: 'pay_at_property',
    paymentStatus: 'PayAtProperty',
    paymentMethod: 'pay_at_property',
    specialRequests: 'Anniversary trip — upper terrace room if available.',
  });

  // Add realistic reviews across listings so ratings look organic
  await Review.create({
    userId: host2._id,
    listingId: createdListings[1]._id,
    bookingId: (
      await Booking.create({
        guestId: host2._id,
        listingId: createdListings[1]._id,
        checkIn: utcDayOffset(-30),
        checkOut: utcDayOffset(-27),
        guests: 2,
        nights: 3,
        pricePerNight: createdListings[1].pricePerNight,
        totalPrice: 3 * createdListings[1].pricePerNight,
        status: 'Confirmed',
      })
    )._id,
    rating: 5,
    comment: 'Cozy wood stove, crisp mountain air, and super fast Wi-Fi for morning calls.',
  });

  await Review.create({
    userId: host1._id,
    listingId: createdListings[2]._id,
    bookingId: (
      await Booking.create({
        guestId: host1._id,
        listingId: createdListings[2]._id,
        checkIn: utcDayOffset(-24),
        checkOut: utcDayOffset(-21),
        guests: 2,
        nights: 3,
        pricePerNight: createdListings[2].pricePerNight,
        totalPrice: 3 * createdListings[2].pricePerNight,
        status: 'Confirmed',
      })
    )._id,
    rating: 5,
    comment: 'Sunlight pours through those loft windows all afternoon. Best SoHo base.',
  });

  await Review.create({
    userId: host1._id,
    listingId: createdListings[3]._id,
    bookingId: (
      await Booking.create({
        guestId: host1._id,
        listingId: createdListings[3]._id,
        checkIn: utcDayOffset(-18),
        checkOut: utcDayOffset(-14),
        guests: 4,
        nights: 4,
        pricePerNight: createdListings[3].pricePerNight,
        totalPrice: 4 * createdListings[3].pricePerNight,
        status: 'Confirmed',
      })
    )._id,
    rating: 5,
    comment: 'Gorgeous heritage courtyard and serene pool just minutes from the coast.',
  });

  return {
    users: { host1, host2, guest },
    listingsCount: createdListings.length,
  };
};

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase({ clearExisting: true }))
    .then((result) => {
      console.info(
        `Seeded ${result.listingsCount} listings and demo accounts (host@stayscape.dev / guest@stayscape.dev, password: Password123!).`
      );
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
