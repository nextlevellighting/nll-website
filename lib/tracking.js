// Carriers the admin can pick, and the tracking page for each
export const CARRIERS = [
  { id: 'usps', name: 'USPS', url: (n) => `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(n)}` },
  { id: 'ups', name: 'UPS', url: (n) => `https://www.ups.com/track?tracknum=${encodeURIComponent(n)}` },
  { id: 'fedex', name: 'FedEx', url: (n) => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(n)}` },
  { id: 'other', name: 'Other', url: () => '' },
];

export function trackingLink(carrierId, number) {
  if (!number) return '';
  const c = CARRIERS.find((x) => x.id === carrierId);
  return c ? c.url(number) : '';
}

export function carrierName(carrierId) {
  return CARRIERS.find((x) => x.id === carrierId)?.name || '';
}
