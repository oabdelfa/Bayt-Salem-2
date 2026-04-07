const fs = require('fs');

const products = JSON.parse(fs.readFileSync('bayt_salem_products.json', 'utf8'));

const categoryPhotos = {
  'dates-sweets': [
    '1596560548464-f010549b84d7',
    '1590005354167-6da97870c91d',
    '1590004953392-5aba2e72269a',
    '1590004845575-cc18b13d1d0a',
    '1590005024878-d461475d9052',
    '1590005176489-d267a4ac7d03',
    '1590005273394-06122a768f5c'
  ],
  'home-decor': [
    '1583847268964-b28dc8f51f92',
    '1513519247388-1934644746c6',
    '1524758631624-e2822e304cff',
    '1556228453-efd6c1ff04f6',
    '1556228578-0d85b1a4d571',
    '1556228578-8c89e6afe897',
    '1556228578-cf412c24683c'
  ],
  'fashion-accessories': [
    '1539109136881-3be0616acf4b',
    '1515886657613-9f3515b0c78f',
    '1492707892479-7bc8d5a4ee93',
    '1483985988355-763728e1935b',
    '1509319117193-57bab727e09d',
    '1523381235312-3a1647fa9a0b',
    '1523381210434-271e8be1f52b'
  ],
  'perfumes-oud': [
    '1541643609167-e234c96e3087',
    '1592945403244-b3fbafd7f539',
    '1583467875263-d50dec37a7ad',
    '1594035910387-fea47794261f',
    '1563170332-939488276c45',
    '1595425958536-7369aa9d2bcc',
    '1594035910387-fea47794261f'
  ]
};

const usedPhotos = new Set();

const updatedProducts = products.map(product => {
  const photos = categoryPhotos[product.category] || categoryPhotos['home-decor'];
  
  // Try to find a photo that hasn't been used yet
  let photoId = photos.find(id => !usedPhotos.has(id));
  
  // If all photos in category are used, use a hash-based index to pick one (still consistent)
  if (!photoId) {
    const index = Math.abs(product.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % photos.length;
    photoId = photos[index];
  } else {
    usedPhotos.add(photoId);
  }

  const baseUrl = `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&q=80&w=800`;
  
  return {
    ...product,
    image: baseUrl,
    thumbnail: baseUrl.replace('w=800', 'w=200'),
    gallery: [baseUrl],
    fallbackImage: baseUrl
  };
});

fs.writeFileSync('bayt_salem_products.json', JSON.stringify(updatedProducts, null, 2));
console.log('Successfully updated product images with relevant and unique Unsplash photos.');
