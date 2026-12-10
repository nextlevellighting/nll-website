// Sample products shown until Supabase is connected.
// Once the database is set up, edit products from /admin instead.
export const PLACEHOLDER_PRODUCTS = [
  {
    id: 'sample-rock-light-kit',
    slug: 'rock-light-kit',
    name: 'Rock Light Kit',
    category: 'Rock Lights',
    short_description: 'Bright 6000K white rock lights for trucks, Jeeps and UTVs.',
    description:
      'Light up the trail, the campsite or the work site. Sealed, potted lights built to take mud, water and road grime.',
    specs: '12V DC\n6000K cool white\nFully potted and waterproof\nIncludes wiring harness and switch',
    price_cents: 14999,
    image_url: '',
    status: 'active',
    sort_order: 1,
  },
  {
    id: 'sample-magnetic-mount',
    slug: 'magnetic-rock-light-mount',
    name: 'Magnetic Rock Light Mount',
    category: 'Mounts',
    short_description: 'No-drill cup-magnet mount — bolt your light on and stick it anywhere steel.',
    description:
      'Our magnetic mounts let you place rock lights without drilling your frame. The light bolts on top; strong cup magnets hold it in place.',
    specs: 'Strong cup magnets\nNo drilling\nBuilt to handle road conditions and truck oils',
    price_cents: 1999,
    image_url: '',
    status: 'active',
    sort_order: 2,
  },
  {
    id: 'sample-switch-panel',
    slug: 'lighting-controller-switch-panel',
    name: 'Lighting Controller + Switch Panel',
    category: 'Controllers',
    short_description: 'Run all your lights and accessories from one clean switch panel.',
    description:
      'A 10-output lighting controller with a matching switch panel, plus an expansion module for even more outputs. Coming soon.',
    specs: '10 outputs on the main controller\nExpansion module adds more outputs\nPlug-and-play connectors',
    price_cents: 0,
    image_url: '',
    status: 'coming_soon',
    sort_order: 3,
  },
];
