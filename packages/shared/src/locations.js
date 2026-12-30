/**
 * Curated city/area presets for manual location selection when GPS is unavailable or denied.
 * Coordinates follow MongoDB GeoJSON convention: [longitude, latitude].
 */
export const PRESET_LOCATIONS = [
  {
    id: 'bhubaneswar-saheed-nagar',
    city: 'Bhubaneswar',
    area: 'Saheed Nagar',
    state: 'Odisha',
    label: 'Saheed Nagar, Bhubaneswar',
    coordinates: [85.8442, 20.2906],
  },
  {
    id: 'bhubaneswar-patia',
    city: 'Bhubaneswar',
    area: 'Patia',
    state: 'Odisha',
    label: 'Patia, Bhubaneswar',
    coordinates: [85.8245, 20.3555],
  },
  {
    id: 'bhubaneswar-old-town',
    city: 'Bhubaneswar',
    area: 'Old Town',
    state: 'Odisha',
    label: 'Old Town, Bhubaneswar',
    coordinates: [85.8336, 20.2382],
  },
  {
    id: 'bhubaneswar-master-canteen',
    city: 'Bhubaneswar',
    area: 'Master Canteen',
    state: 'Odisha',
    label: 'Master Canteen, Bhubaneswar',
    coordinates: [85.8415, 20.2683],
  },
  {
    id: 'cuttack-buxi-bazar',
    city: 'Cuttack',
    area: 'Buxi Bazar',
    state: 'Odisha',
    label: 'Buxi Bazar, Cuttack',
    coordinates: [85.8758, 20.4649],
  },
  {
    id: 'puri-grand-road',
    city: 'Puri',
    area: 'Grand Road',
    state: 'Odisha',
    label: 'Grand Road, Puri',
    coordinates: [85.8249, 19.8077],
  },
  {
    id: 'bengaluru-indiranagar',
    city: 'Bengaluru',
    area: 'Indiranagar',
    state: 'Karnataka',
    label: 'Indiranagar, Bengaluru',
    coordinates: [77.6408, 12.9784],
  },
  {
    id: 'mumbai-dadar',
    city: 'Mumbai',
    area: 'Dadar West',
    state: 'Maharashtra',
    label: 'Dadar West, Mumbai',
    coordinates: [72.8424, 19.0178],
  },
  {
    id: 'delhi-cp',
    city: 'New Delhi',
    area: 'Connaught Place',
    state: 'Delhi',
    label: 'Connaught Place, New Delhi',
    coordinates: [77.2167, 28.6315],
  },
  {
    id: 'kolkata-park-street',
    city: 'Kolkata',
    area: 'Park Street',
    state: 'West Bengal',
    label: 'Park Street, Kolkata',
    coordinates: [88.3526, 22.5535],
  },
];

export const DEFAULT_LOCATION = PRESET_LOCATIONS[0];
