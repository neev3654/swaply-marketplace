import type { ProductCardItem } from '@/components';

// Development-only sample data used solely to preview UI components before Listings API integration
export interface SampleListing extends ProductCardItem {
  description: string;
  sellerId: string;
  sellerName: string;
  sellerCollege: string;
}

export const SAMPLE_LISTINGS: SampleListing[] = [
  {
    _id: 'sample-1',
    title: 'Engineering Mathematics Vol. 2 (B.S. Grewal)',
    price: 350,
    category: 'Books',
    condition: 'Like New',
    listingType: 'For Sale',
    status: 'Available',
    college: 'NIT Surat',
    sellerId: 'sample-seller-1',
    sellerName: 'Rohan Mehta',
    sellerCollege: 'NIT Surat',
    description:
      'Clean edition with minimal pencil markings. Used for one semester only.',
  },
  {
    _id: 'sample-2',
    title: 'Casio fx-991EX Scientific Calculator',
    price: 750,
    category: 'Electronics',
    condition: 'Good',
    listingType: 'For Sale',
    status: 'Available',
    college: 'NIT Surat',
    sellerId: 'sample-seller-2',
    sellerName: 'Priya Patel',
    sellerCollege: 'NIT Surat',
    description:
      'Working perfectly with original slide cover. Allowed in university exams.',
  },
  {
    _id: 'sample-3',
    title: 'Adjustable Hostel Study Lamp',
    price: 0,
    category: 'Furniture',
    condition: 'Good',
    listingType: 'Free',
    status: 'Available',
    college: 'Campus Hostel B',
    sellerId: 'sample-seller-3',
    sellerName: 'Kabir Shah',
    sellerCollege: 'Campus Hostel B',
    description:
      'Giving away before moving out of hostel. Warm LED bulb included.',
  },
  {
    _id: 'sample-4',
    title: 'Drawing Board & T-Square Kit',
    price: 0,
    category: 'Stationery',
    condition: 'Like New',
    listingType: 'Exchange',
    status: 'Reserved',
    college: 'Design Block',
    sellerId: 'sample-seller-4',
    sellerName: 'Ananya Verma',
    sellerCollege: 'Design Block',
    description:
      'Open to exchanging for a USB-C laptop stand or Data Structures textbook.',
  },
];
