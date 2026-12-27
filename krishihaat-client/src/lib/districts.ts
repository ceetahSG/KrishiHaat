/**
 * Canonical 64 districts of Bangladesh, grouped by division (matching
 * DATABASE.md §8.3). MUST stay identical to
 * krishihaat-server/src/lib/districts.ts.
 */
export const DISTRICTS = [
  // Barishal (6)
  "Barguna",
  "Barishal",
  "Bhola",
  "Jhalokati",
  "Patuakhali",
  "Pirojpur",
  // Chattogram (11)
  "Bandarban",
  "Brahmanbaria",
  "Chandpur",
  "Chattogram",
  "Cox's Bazar",
  "Cumilla",
  "Feni",
  "Khagrachhari",
  "Lakshmipur",
  "Noakhali",
  "Rangamati",
  // Dhaka (13)
  "Dhaka",
  "Faridpur",
  "Gazipur",
  "Gopalganj",
  "Kishoreganj",
  "Madaripur",
  "Manikganj",
  "Munshiganj",
  "Narayanganj",
  "Narsingdi",
  "Rajbari",
  "Shariatpur",
  "Tangail",
  // Khulna (10)
  "Bagerhat",
  "Chuadanga",
  "Jashore",
  "Jhenaidah",
  "Khulna",
  "Kushtia",
  "Magura",
  "Meherpur",
  "Narail",
  "Satkhira",
  // Mymensingh (4)
  "Jamalpur",
  "Mymensingh",
  "Netrokona",
  "Sherpur",
  // Rajshahi (8)
  "Bogura",
  "Chapainawabganj",
  "Joypurhat",
  "Naogaon",
  "Natore",
  "Pabna",
  "Rajshahi",
  "Sirajganj",
  // Rangpur (8)
  "Dinajpur",
  "Gaibandha",
  "Kurigram",
  "Lalmonirhat",
  "Nilphamari",
  "Panchagarh",
  "Rangpur",
  "Thakurgaon",
  // Sylhet (4)
  "Habiganj",
  "Moulvibazar",
  "Sunamganj",
  "Sylhet",
] as const;

export type District = (typeof DISTRICTS)[number];

/** Alphabetical view for form selects (DESIGN_SYSTEM §5.3). */
export const DISTRICTS_ALPHABETICAL: readonly District[] = [...DISTRICTS].sort(
  (a, b) => a.localeCompare(b, "en"),
);
