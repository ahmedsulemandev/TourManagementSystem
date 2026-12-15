export const destinationImages = {
  201: '/images/destinations/hunza.jpg',
  202: '/images/destinations/skardu.jpg',
  203: '/images/destinations/murree.jpg',
  204: '/images/destinations/naran.jpg',
  205: '/images/destinations/swat.jpg',
};

const imageByName = {
  'hunza valley': destinationImages[201],
  skardu: destinationImages[202],
  murree: destinationImages[203],
  naran: destinationImages[204],
  swat: destinationImages[205],
};

export const imageForDestinationName = (name) => imageByName[name?.trim().toLowerCase()];
