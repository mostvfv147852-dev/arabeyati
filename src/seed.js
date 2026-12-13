const config = require('./config');
const { hashPassword } = require('./auth');
const { slugify } = require('./util');

// صور من Unsplash (مجانية الاستخدام) - تتغير من لوحة التحكم لو حبيت
const photo = (id, w, h) => 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 1200) + '&h=' + (h || 800) + '&q=80';

const INTERIOR = '1449965408869-eaa3f722e40d';
const ENGINE = '1625047509248-ec889cbff17f';

const CAR_PHOTOS = {
  mustangBlue: '1552519507-da3b142c6e3d',
  bmw4: '1502877338535-766e1452684a',
  cruze: '1541899481282-d53bffe3c35d',
  hyundaiRed: '1550355291-bbee04a92027',
  gle: '1533473359331-0135ef1b58bf',
  fiat: '1549317661-bd32c8ce0db2',
  bmw5: '1555215695-3004980ad54e',
  amg: '1553440569-bcc63803a83d',
  lamboWhite: '1544829099-b9a0c07fad1a',
  lamboYellow: '1503736334956-4c8f8e92946d',
  bmw6: '1523983388277-336a66bf9bcd',
  camaro: '1492144534655-ae79c964c9d7',
  audiQ5: '1517524008697-84bbe3c3fd98',
  audiTT: '1502161254066-6c74afbf07aa',
  alfa: '1507136566006-cfc505b114fc',
  mclaren: '1542362567-b07e54358753',
  amgYellow: '1605559424843-9e4c228bf1c2',
  porsche: '1594502184342-2e12f877aa73',
  elantra: '1619767886558-efdc259cde1a',
  audiA7: '1616422285623-13ff0162193c',
  teslaY: '1617788138017-80ad40651399',
  mustangRed: '1597404294360-feeeda04612e',
  huracan: '1580414057403-c5f451f30e1c',
  panamera: '1503376780353-7e6692767b70',
  mustangBlack: '1494976388531-d1058494cdd8',
  gtr: '1568605117036-5fe5e7bab0b7',
  tailNight: '1493238792000-8113da705763'
};

const PART_PHOTOS = {
  engine: '1625047509248-ec889cbff17f',
  brakes: '1615906655593-ad0386982a0f',
  electrical: '1581092918056-0c4c3acd3789',
  suspension: '1558618666-fcd25c85cd64',
  tires: '1578844251758-2f71da64c96f',
  oils: '1619642751034-765dfdf7c58e',
  ac: '1558618666-fcd25c85cd64',
  body: '1607860108855-64acf2078ed9',
  lighting: '1581092918056-0c4c3acd3789',
  gearbox: '1615906655593-ad0386982a0f',
  shop: '1530046339160-ce3e530c7d2f',
  interior: '1449965408869-eaa3f722e40d'
};

const CATEGORIES = [
  { slug: 'engine', name: 'محرك', icon: 'engine', image: '/img/parts/sparkplugs.jpg', blurb: 'بوجيهات، طرمبات، جوانات، كاتينة' },
  { slug: 'brakes', name: 'فرامل', icon: 'brake', image: '/img/parts/brakepads.jpg', blurb: 'تيل، هوبات، اسطوانات، زيت فرامل' },
  { slug: 'electrical', name: 'كهرباء وإلكترونيات', icon: 'bolt', image: '/img/parts/battery.jpg', blurb: 'بطاريات، دينامو، كويلات، كنترول' },
  { slug: 'suspension', name: 'تعليق وعفشة', icon: 'suspension', image: '/img/parts/suspension.jpg', blurb: 'مساعدين، مقصات، بلي، سوست' },
  { slug: 'tires', name: 'إطارات وجنوط', icon: 'tire', image: '/img/parts/tire.jpg', blurb: 'إطارات، جنوط، صواميل، ترصيص' },
  { slug: 'oils', name: 'زيوت وفلاتر', icon: 'oil', image: '/img/parts/engineoil.jpg', blurb: 'زيوت موتور، فلاتر هواء وزيت ومكيف' },
  { slug: 'ac', name: 'تكييف وتبريد', icon: 'ac', image: '/img/parts/cooling.jpg', blurb: 'كمبروسر، رادياتير، فريون، مراوح' },
  { slug: 'body', name: 'بودي وإكسسوارات', icon: 'body', image: '/img/parts/mirror.jpg', blurb: 'كشافات، مرايا، فرش، دواسات' },
  { slug: 'lighting', name: 'إضاءة', icon: 'light', image: '/img/parts/headlight.jpg', blurb: 'لمبات LED، زينون، كشافات شبورة' },
  { slug: 'gearbox', name: 'ناقل حركة', icon: 'gear', image: '/img/parts/atf.jpg', blurb: 'زيت فتيس، كلتش، كبالن، فلاتر' }
];

const BASE_FEATURES = ['تكييف', 'باور ستيرنج', 'زجاج كهرباء', 'وسائد هوائية', 'فرامل ABS', 'بلوتوث', 'شاشة لمس', 'كاميرا خلفية'];

function daysAgo(n) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}


// صور محلية مطابقة لنوع كل قطعة غيار
const PART_IMG = {
  1: '/img/parts/sparkplugs.jpg',
  2: '/img/parts/oilfilter.jpg',
  3: '/img/parts/fuelpump.jpg',
  4: '/img/parts/timingkit.jpg',
  5: '/img/parts/timingkit.jpg',
  6: '/img/parts/headgasket.jpg',
  7: '/img/parts/headgasket.jpg',
  8: '/img/parts/brakepads.jpg',
  9: '/img/parts/brakepads.jpg',
  10: '/img/parts/brakedisc.jpg',
  11: '/img/parts/brakedisc.jpg',
  12: '/img/parts/brakefluid.jpg',
  13: '/img/parts/brakepads.jpg',
  14: '/img/parts/battery.jpg',
  15: '/img/parts/battery.jpg',
  16: '/img/parts/alternator.jpg',
  17: '/img/parts/alternator.jpg',
  18: '/img/parts/coil.jpg',
  19: '/img/parts/ecu.jpg',
  20: '/img/parts/shockabsorber.jpg',
  21: '/img/parts/shockabsorber.jpg',
  22: '/img/parts/suspension.jpg',
  23: '/img/parts/suspension.jpg',
  24: '/img/parts/suspension.jpg',
  25: '/img/parts/shockabsorber.jpg',
  26: '/img/parts/tire.jpg',
  27: '/img/parts/tire.jpg',
  28: '/img/parts/tire.jpg',
  29: '/img/parts/wheel.jpg',
  30: '/img/parts/wheel.jpg',
  31: '/img/parts/wheel.jpg',
  32: '/img/parts/engineoil.jpg',
  33: '/img/parts/engineoil.jpg',
  34: '/img/parts/engineoil.jpg',
  35: '/img/parts/airfilter.jpg',
  36: '/img/parts/airfilter.jpg',
  37: '/img/parts/airfilter.jpg',
  38: '/img/parts/airfilter.jpg',
  39: '/img/parts/cooling.jpg',
  40: '/img/parts/radiator.jpg',
  41: '/img/parts/cooling.jpg',
  42: '/img/parts/cooling.jpg',
  43: '/img/parts/cooling.jpg',
  44: '/img/parts/cooling.jpg',
  45: '/img/parts/headlight.jpg',
  46: '/img/parts/mirror.jpg',
  47: '/img/parts/mirror.jpg',
  48: '/img/parts/mats.jpg',
  49: '/img/parts/mats.jpg',
  50: '/img/parts/mats.jpg',
  51: '/img/parts/wipers.jpg',
  52: '/img/parts/bulbs.jpg',
  53: '/img/parts/headlight.jpg',
  54: '/img/parts/bulbs.jpg',
  55: '/img/parts/atf.jpg',
  56: '/img/parts/clutch.jpg',
  57: '/img/parts/atf.jpg',
  58: '/img/parts/clutch.jpg',
};

function buildCars() {
  const list = [];
  let id = 0;
  function add(o) {
    id += 1;
    const isNew = o.condition === 'new';
    list.push({
      id: id,
      slug: slugify(o.brand + ' ' + o.model + ' ' + o.year),
      title: o.title,
      brand: o.brand,
      model: o.model,
      year: o.year,
      price: o.price,
      oldPrice: o.oldPrice || null,
      condition: o.condition || 'used',
      mileage: isNew ? 0 : o.mileage,
      transmission: o.transmission || 'automatic',
      fuel: o.fuel || 'petrol',
      bodyType: o.bodyType || 'سيدان',
      engine: o.engine || '1600 سي سي',
      power: o.power || '',
      seats: o.seats || 5,
      color: o.color || 'أبيض',
      city: o.city || 'القاهرة',
      description: o.description,
      features: (o.features || BASE_FEATURES).slice(),
      images: ['/img/cars/' + id + '.jpg'],
      featured: !!o.featured,
      sold: false,
      views: 40 + ((id * 37) % 420),
      createdAt: daysAgo(id * 2 + 1)
    });
  }

  add({
    title: 'تويوتا كورولا 2023 - فابريكة بالكامل', brand: 'تويوتا', model: 'كورولا', year: 2023,
    price: 1450000, mileage: 42000, color: 'رمادي', city: 'القاهرة', photo: CAR_PHOTOS.bmw5, featured: true,
    engine: '1600 سي سي', power: '122 حصان',
    description: 'كورولا موديل 2023 فابريكة بالكامل من غير أي دهان، صيانة دورية في التوكيل، رخصة سنة. العربية بحالة الزيرو وماشية مسافة قليلة جداً.',
    features: BASE_FEATURES.concat(['مثبت سرعة', 'حساسات ركن', 'مفتاح ذكي'])
  });
  add({
    title: 'هيونداي إلنترا 2024 زيرو', brand: 'هيونداي', model: 'إلنترا', year: 2024,
    price: 1320000, condition: 'new', color: 'أبيض', city: 'الجيزة', photo: CAR_PHOTOS.elantra, featured: true,
    engine: '1600 سي سي', power: '128 حصان',
    description: 'إلنترا زيرو موديل 2024، ضمان الوكيل خمس سنين، تقفيل كوري. متوفرة بأكثر من لون والتسليم فوري.',
    features: BASE_FEATURES.concat(['شاشة 10 بوصة', 'شاحن لاسلكي', 'إضاءة LED'])
  });
  add({
    title: 'كيا سيراتو 2022 - أول مالك', brand: 'كيا', model: 'سيراتو', year: 2022,
    price: 1150000, mileage: 68000, color: 'أسود', city: 'مدينة نصر', photo: CAR_PHOTOS.bmw6, featured: true,
    engine: '1600 سي سي', power: '128 حصان',
    description: 'سيراتو 2022 أول مالك، صيانة منتظمة، جنوط أصلية، العربية ماشية 68 ألف كيلو. مش محتاجة أي مصاريف.'
  });
  add({
    title: 'نيسان صني 2021 - اقتصادية جداً', brand: 'نيسان', model: 'صني', year: 2021,
    price: 720000, mileage: 95000, color: 'فضي', city: 'المعادي', photo: CAR_PHOTOS.cruze,
    engine: '1500 سي سي', power: '108 حصان',
    description: 'صني 2021 استعمال شخصي، موتور وفتيس بحالة ممتازة، تكييف تلاجة، استهلاك بنزين اقتصادي جداً ومناسبة للمشاوير اليومية.'
  });
  add({
    title: 'شيفروليه أوبترا 2020', brand: 'شيفروليه', model: 'أوبترا', year: 2020,
    price: 680000, mileage: 112000, color: 'أبيض', city: 'الجيزة', photo: CAR_PHOTOS.fiat,
    engine: '1500 سي سي', power: '110 حصان',
    description: 'أوبترا 2020 ماشية 112 ألف كيلو، عربية عائلية واسعة وقطع غيارها متوفرة ورخيصة، الفتيس أوتوماتيك سليم.'
  });
  add({
    title: 'ميتسوبيشي لانسر 2019', brand: 'ميتسوبيشي', model: 'لانسر', year: 2019,
    price: 520000, mileage: 145000, color: 'رمادي', city: 'طنطا', photo: CAR_PHOTOS.panamera,
    engine: '1600 سي سي', power: '117 حصان',
    description: 'لانسر الشكل القديم المعروف بالاعتمادية، ماشية 145 ألف كيلو، مغيرلها طقم كاتينة وسيور، عربية بتستحمل الشغل.'
  });
  add({
    title: 'سكودا أوكتافيا 2023 - A7', brand: 'سكودا', model: 'أوكتافيا', year: 2023,
    price: 1680000, mileage: 38000, color: 'أزرق', city: 'الشيخ زايد', photo: CAR_PHOTOS.bmw4, featured: true,
    engine: '1400 سي سي تيربو', power: '150 حصان',
    description: 'أوكتافيا A7 تيربو موديل 2023، فابريكة، صيانة الوكيل، عربية واسعة جداً وثبات عالي على الطريق، بحالة ممتازة.'
  });
  add({
    title: 'بيجو 301 2022', brand: 'بيجو', model: '301', year: 2022,
    price: 890000, mileage: 61000, color: 'أبيض', city: 'الإسكندرية', photo: CAR_PHOTOS.audiA7,
    engine: '1600 سي سي', power: '115 حصان',
    description: 'بيجو 301 موديل 2022، ماشية 61 ألف كيلو، عربية عائلية بشنطة واسعة، تكييف قوي وموتور اقتصادي.'
  });
  add({
    title: 'رينو لوجان 2021', brand: 'رينو', model: 'لوجان', year: 2021,
    price: 610000, mileage: 88000, color: 'فضي', city: '6 أكتوبر', photo: CAR_PHOTOS.camaro,
    engine: '1600 سي سي', power: '105 حصان',
    description: 'لوجان 2021 اقتصادية وقطع غيارها رخيصة، مناسبة جداً للاستخدام اليومي والمشاوير الطويلة، حالة الموتور ممتازة.'
  });
  add({
    title: 'فيات تيبو 2022', brand: 'فيات', model: 'تيبو', year: 2022,
    price: 830000, mileage: 54000, color: 'أحمر', city: 'القاهرة', photo: CAR_PHOTOS.hyundaiRed,
    engine: '1600 سي سي', power: '110 حصان',
    description: 'تيبو 2022 ماشية 54 ألف كيلو، تصميم شبابي وموتور قوي، صيانة دورية منتظمة وكل الفلاتر متغيرة.'
  });
  add({
    title: 'سوزوكي سويفت 2023', brand: 'سوزوكي', model: 'سويفت', year: 2023,
    price: 780000, mileage: 26000, color: 'أحمر', city: 'مدينة نصر', photo: CAR_PHOTOS.alfa,
    engine: '1200 سي سي', power: '83 حصان',
    description: 'سويفت 2023 ماشية 26 ألف كيلو بس، عربية صغيرة ورشيقة جداً في الزحمة، استهلاك بنزين ممتاز وباركينج سهل.'
  });
  add({
    title: 'MG 5 2024 زيرو', brand: 'MG', model: '5', year: 2024,
    price: 950000, condition: 'new', color: 'أبيض', city: 'القاهرة', photo: CAR_PHOTOS.teslaY,
    engine: '1500 سي سي', power: '114 حصان',
    description: 'MG 5 موديل 2024 زيرو، ضمان الوكيل، فل أوبشن، شاشة كبيرة وكاميرا خلفية وحساسات. متوفرة للاستلام الفوري.'
  });
  add({
    title: 'BYD F3 2022', brand: 'BYD', model: 'F3', year: 2022,
    price: 700000, mileage: 47000, color: 'رمادي', city: 'الجيزة', photo: CAR_PHOTOS.audiTT,
    engine: '1500 سي سي', power: '109 حصان',
    description: 'BYD F3 موديل 2022، عربية اقتصادية جداً وقطع غيارها متوفرة، ماشية 47 ألف كيلو وبحالة جيدة.'
  });
  add({
    title: 'شيري تيجو 8 2024 - 7 راكب', brand: 'شيري', model: 'تيجو 8', year: 2024,
    price: 1750000, condition: 'new', color: 'أبيض', city: 'القاهرة', photo: CAR_PHOTOS.gle, bodyType: 'SUV', seats: 7, featured: true,
    engine: '1600 سي سي تيربو', power: '197 حصان',
    description: 'تيجو 8 زيرو 7 راكب، موتور تيربو قوي وتجهيزات كاملة، مناسبة للعائلات الكبيرة والسفر. ضمان خمس سنين.'
  });
  add({
    title: 'تويوتا راف فور 2022', brand: 'تويوتا', model: 'راف فور', year: 2022,
    price: 2450000, mileage: 44000, color: 'رمادي', city: 'الشيخ زايد', photo: CAR_PHOTOS.audiQ5, bodyType: 'SUV',
    engine: '2000 سي سي', power: '173 حصان',
    description: 'راف فور 2022 دفع رباعي، ماشية 44 ألف كيلو، عربية SUV عملية واعتمادية، صيانة الوكيل بالكامل.'
  });
  add({
    title: 'هيونداي توسان 2023', brand: 'هيونداي', model: 'توسان', year: 2023,
    price: 2150000, mileage: 31000, color: 'أبيض', city: 'الإسكندرية', photo: CAR_PHOTOS.teslaY, bodyType: 'SUV',
    engine: '1600 سي سي تيربو', power: '180 حصان',
    description: 'توسان 2023 الشكل الجديد، فابريكة، ماشية 31 ألف كيلو، تجهيزات كاملة وشاشة كبيرة وتكييف مزدوج.'
  });
  add({
    title: 'كيا سبورتاج 2023', brand: 'كيا', model: 'سبورتاج', year: 2023,
    price: 2300000, mileage: 35000, color: 'أسود', city: 'القاهرة', photo: CAR_PHOTOS.amg, bodyType: 'SUV',
    engine: '1600 سي سي تيربو', power: '180 حصان',
    description: 'سبورتاج 2023 بحالة ممتازة، ماشية 35 ألف كيلو، فتحة سقف ومقاعد جلد وكاميرا 360، صيانة منتظمة.'
  });
  add({
    title: 'نيسان قشقاي 2021', brand: 'نيسان', model: 'قشقاي', year: 2021,
    price: 1650000, mileage: 72000, color: 'فضي', city: 'المعادي', photo: CAR_PHOTOS.bmw5, bodyType: 'SUV',
    engine: '1600 سي سي', power: '115 حصان',
    description: 'قشقاي 2021 ماشية 72 ألف كيلو، عربية SUV مريحة واقتصادية، تكييف قوي وشنطة واسعة للسفر.'
  });
  add({
    title: 'مرسيدس C180 2019', brand: 'مرسيدس', model: 'C180', year: 2019,
    price: 2900000, mileage: 78000, color: 'أسود', city: 'القاهرة', photo: CAR_PHOTOS.amg, featured: true,
    engine: '1600 سي سي تيربو', power: '156 حصان',
    description: 'C180 موديل 2019، فابريكة بالكامل، صيانة الوكيل، مقاعد جلد وفتحة سقف. العربية بحالة ممتازة وبتحس فيها بالفخامة.'
  });
  add({
    title: 'BMW 320i 2020', brand: 'BMW', model: '320i', year: 2020,
    price: 3100000, mileage: 65000, color: 'أبيض', city: 'الشيخ زايد', photo: CAR_PHOTOS.bmw4,
    engine: '2000 سي سي تيربو', power: '184 حصان',
    description: 'BMW 320i موديل 2020، ماشية 65 ألف كيلو، صيانة دورية في التوكيل، أداء رياضي وثبات ممتاز على الطريق السريع.'
  });
  add({
    title: 'أودي A4 2019', brand: 'أودي', model: 'A4', year: 2019,
    price: 2750000, mileage: 84000, color: 'رمادي', city: 'الجيزة', photo: CAR_PHOTOS.audiA7,
    engine: '1400 سي سي تيربو', power: '150 حصان',
    description: 'أودي A4 موديل 2019 بحالة جيدة جداً، فابريكة، صيانة منتظمة، تجهيزات كاملة وشاشة ملاحة.'
  });
  add({
    title: 'فولكس فاجن جولف 7 2018', brand: 'فولكس فاجن', model: 'جولف 7', year: 2018,
    price: 1350000, mileage: 118000, color: 'أبيض', city: 'القاهرة', photo: CAR_PHOTOS.cruze,
    engine: '1400 سي سي تيربو', power: '125 حصان',
    description: 'جولف 7 موديل 2018، عربية شبابية بأداء قوي وثبات ممتاز، ماشية 118 ألف كيلو وصيانتها منتظمة.'
  });
  add({
    title: 'هوندا سيفيك 2021', brand: 'هوندا', model: 'سيفيك', year: 2021,
    price: 1550000, mileage: 58000, color: 'أحمر', city: 'مدينة نصر', photo: CAR_PHOTOS.mustangRed,
    engine: '1500 سي سي تيربو', power: '180 حصان',
    description: 'سيفيك 2021 تيربو، ماشية 58 ألف كيلو، أداء رياضي وشكل شبابي، صيانة منتظمة وحالة ممتازة.'
  });
  add({
    title: 'سيات ليون 2019', brand: 'سيات', model: 'ليون', year: 2019,
    price: 1100000, mileage: 96000, color: 'أزرق', city: '6 أكتوبر', photo: CAR_PHOTOS.bmw6,
    engine: '1400 سي سي تيربو', power: '125 حصان',
    description: 'ليون 2019 ماشية 96 ألف كيلو، عربية أوروبية بثبات عالي وموتور تيربو اقتصادي، بحالة جيدة جداً.'
  });
  add({
    title: 'بورش 911 2021 - حالة نادرة', brand: 'بورش', model: '911', year: 2021,
    price: 8500000, mileage: 14000, color: 'أبيض', city: 'القاهرة', photo: CAR_PHOTOS.porsche, featured: true,
    engine: '3000 سي سي توين تيربو', power: '385 حصان', seats: 4,
    description: 'بورش 911 موديل 2021، ماشية 14 ألف كيلو بس، حالة نادرة وصيانة الوكيل بالكامل. عربية لعشاق الأداء.'
  });
  add({
    title: 'تيسلا موديل 3 2022 - كهرباء', brand: 'تيسلا', model: 'موديل 3', year: 2022,
    price: 2600000, mileage: 29000, color: 'أبيض', city: 'القاهرة', photo: CAR_PHOTOS.teslaY, fuel: 'electric',
    engine: 'كهرباء بالكامل', power: '283 حصان',
    description: 'موديل 3 كهربائية بالكامل، مدى 480 كم للشحنة، شحن سريع، ماشية 29 ألف كيلو. صيانة شبه معدومة وتكلفة تشغيل منخفضة جداً.'
  });
  add({
    title: 'مرسيدس GLE 2020 - SUV فخم', brand: 'مرسيدس', model: 'GLE', year: 2020,
    price: 4200000, mileage: 61000, color: 'أسود', city: 'الشيخ زايد', photo: CAR_PHOTOS.gle, bodyType: 'SUV', seats: 5,
    engine: '2000 سي سي تيربو', power: '258 حصان',
    description: 'GLE موديل 2020، SUV فخم بحالة ممتازة، صيانة الوكيل، تجهيزات كاملة وفتحة سقف بانوراما.'
  });

  return list;
}

function buildParts() {
  const list = [];
  let id = 0;
  function add(o) {
    id += 1;
    const cat = CATEGORIES.find((c) => c.slug === o.category) || CATEGORIES[0];
    list.push({
      id: id,
      slug: slugify(o.name + ' ' + id),
      name: o.name,
      category: cat.slug,
      categoryName: cat.name,
      brand: o.brand,
      sku: 'ARB-' + String(1000 + id),
      price: o.price,
      oldPrice: o.oldPrice || null,
      stock: o.stock === undefined ? 5 + (id % 20) : o.stock,
      unit: o.unit || 'قطعة',
      condition: o.condition || 'new',
      fits: o.fits || [],
      description: o.description || 'قطعة أصلية بضمان، متوفرة للاستلام من الفرع أو التوصيل داخل القاهرة والجيزة.',
      image: PART_IMG[id] || '/img/parts/engineoil.jpg',
      featured: !!o.featured,
      createdAt: daysAgo(id % 40)
    });
  }

  // محرك
  add({ name: 'طقم بوجيهات إيريديوم (4 قطع)', category: 'engine', brand: 'NGK', price: 950, fits: ['تويوتا كورولا', 'هيونداي إلنترا'], featured: true });
  add({ name: 'فلتر زيت أصلي', category: 'engine', brand: 'Mobis', price: 320, fits: ['هيونداي', 'كيا'], description: 'فلتر زيت أصلي يحمي الموتور ويطيل عمر الزيت.' });
  add({ name: 'طرمبة بنزين كهربائية', category: 'engine', brand: 'Denso', price: 2400, fits: ['نيسان صني'] });
  add({ name: 'طقم كاتينة كامل', category: 'engine', brand: 'Gates', price: 3100, fits: ['كيا سيراتو'], description: 'طقم كاتينة بالبلي والشداد، يُنصح بتغييره كل 60 ألف كم.' });
  add({ name: 'سير دينامو', category: 'engine', brand: 'Gates', price: 480, fits: ['شيفروليه أوبترا'] });
  add({ name: 'طقم جوان وش السلندر', category: 'engine', brand: 'Febi', price: 1850, fits: ['تويوتا كورولا'] });
  add({ name: 'وش سلندر', category: 'engine', brand: 'Mahle', price: 4200, fits: ['ميتسوبيشي لانسر'] });

  // فرامل
  add({ name: 'طقم تيل فرامل أمامي', category: 'brakes', brand: 'Brembo', price: 1250, fits: ['تويوتا كورولا'], featured: true, description: 'تيل فرامل أمامي عالي الأداء، فرملة ثابتة وأقل صوت.' });
  add({ name: 'طقم تيل فرامل خلفي', category: 'brakes', brand: 'Bosch', price: 980, fits: ['هيونداي إلنترا'] });
  add({ name: 'هوب فرامل أمامي (قطعتين)', category: 'brakes', brand: 'Brembo', price: 2200, fits: ['كيا سيراتو'] });
  add({ name: 'اسطوانة فرامل', category: 'brakes', brand: 'TRW', price: 1450, fits: ['نيسان صني'] });
  add({ name: 'زيت فرامل DOT4 - 500 مل', category: 'brakes', brand: 'Bosch', price: 180 });
  add({ name: 'طقم خراطيم فرامل', category: 'brakes', brand: 'Febi', price: 650, fits: ['شيفروليه أوبترا'] });

  // كهرباء
  add({ name: 'بطارية 70 أمبير', category: 'electrical', brand: 'Varta', price: 3600, featured: true, description: 'بطارية 70 أمبير بضمان سنة، مناسبة للعربيات الحديثة والمكيفة.' });
  add({ name: 'بطارية 55 أمبير', category: 'electrical', brand: 'Chloride', price: 2900 });
  add({ name: 'دينامو', category: 'electrical', brand: 'Denso', price: 6800, fits: ['تويوتا كورولا 2014-2019'] });
  add({ name: 'مارش (سلف)', category: 'electrical', brand: 'Valeo', price: 4500, fits: ['هيونداي إلنترا'] });
  add({ name: 'طقم كويلات (4 قطع)', category: 'electrical', brand: 'Bosch', price: 3200, fits: ['كيا سيراتو'] });
  add({ name: 'كنترول ECU', category: 'electrical', brand: 'Mitsubishi', price: 7500, fits: ['ميتسوبيشي لانسر'] });

  // تعليق
  add({ name: 'مساعدين أمامي (قطعتين)', category: 'suspension', brand: 'KYB', price: 3800, fits: ['تويوتا كورولا'], featured: true });
  add({ name: 'مساعدين خلفي (قطعتين)', category: 'suspension', brand: 'Monroe', price: 3100, fits: ['هيونداي إلنترا'] });
  add({ name: 'طقم بيض مقصات', category: 'suspension', brand: 'Febi', price: 1250, fits: ['كيا سيراتو'] });
  add({ name: 'جلد مقصات', category: 'suspension', brand: 'Febi', price: 480, fits: ['نيسان صني'] });
  add({ name: 'طقم بلي عجل أمامي', category: 'suspension', brand: 'SKF', price: 1650, fits: ['شيفروليه أوبترا'] });
  add({ name: 'سوست أمامي', category: 'suspension', brand: 'KYB', price: 2100, fits: ['تويوتا كورولا'] });

  // إطارات
  add({ name: 'إطار ميشلان 205/55 R16', category: 'tires', brand: 'Michelin', price: 4200, unit: 'إطار', featured: true, description: 'إطار ميشلان أصلي، ثبات عالي وهدوء على الطريق، ضمان الوكيل.' });
  add({ name: 'إطار بريدجستون 195/65 R15', category: 'tires', brand: 'Bridgestone', price: 3600, unit: 'إطار' });
  add({ name: 'إطار كونتيننتال 225/45 R17', category: 'tires', brand: 'Continental', price: 5100, unit: 'إطار' });
  add({ name: 'طقم جنوط 17 بوصة (4 قطع)', category: 'tires', brand: 'CMS', price: 12500, unit: 'طقم' });
  add({ name: 'طقم جنوط 15 بوصة رياضية', category: 'tires', brand: 'Advanti', price: 8900, unit: 'طقم' });
  add({ name: 'طقم صواميل جنوط كروم', category: 'tires', brand: 'Generic', price: 350, unit: 'طقم' });

  // زيوت وفلاتر
  add({ name: 'زيت موتور موبيل 1 5W-30 (4 لتر)', category: 'oils', brand: 'Mobil 1', price: 2850, unit: 'جالون', featured: true, description: 'زيت تخليقي كامل، يحمي الموتور ويقلل الاستهلاك، مناسب للعربيات الحديثة.' });
  add({ name: 'زيت كاسترول 10W-40 (4 لتر)', category: 'oils', brand: 'Castrol', price: 1950, unit: 'جالون' });
  add({ name: 'زيت توتال 5W-40 (5 لتر)', category: 'oils', brand: 'Total', price: 3100, unit: 'جالون' });
  add({ name: 'فلتر هواء', category: 'oils', brand: 'Mann', price: 420, fits: ['تويوتا كورولا'] });
  add({ name: 'فلتر هواء', category: 'oils', brand: 'Mann', price: 390, fits: ['هيونداي إلنترا'] });
  add({ name: 'فلتر مكيف', category: 'oils', brand: 'Mann', price: 280, fits: ['كيا سيراتو'] });
  add({ name: 'فلتر بنزين', category: 'oils', brand: 'Bosch', price: 550, fits: ['نيسان صني'] });

  // تكييف
  add({ name: 'كمبروسر تكييف', category: 'ac', brand: 'Denso', price: 9500, fits: ['تويوتا كورولا'], featured: true });
  add({ name: 'رادياتير مياه', category: 'ac', brand: 'Valeo', price: 4200, fits: ['هيونداي إلنترا'] });
  add({ name: 'مروحة تكييف', category: 'ac', brand: 'Valeo', price: 2300, fits: ['كيا سيراتو'] });
  add({ name: 'شحن فريون R134a', category: 'ac', brand: 'Generic', price: 450, unit: 'خدمة' });
  add({ name: 'ثرموستات', category: 'ac', brand: 'Gates', price: 380, fits: ['نيسان صني'] });
  add({ name: 'طرمبة مياه', category: 'ac', brand: 'Gates', price: 1250, fits: ['شيفروليه أوبترا'] });

  // بودي وإكسسوارات
  add({ name: 'كشاف أمامي LED', category: 'body', brand: 'Hella', price: 3400, fits: ['تويوتا كورولا'], featured: true });
  add({ name: 'إشارة مرايا جانبية', category: 'body', brand: 'Mobis', price: 850, fits: ['هيونداي إلنترا'] });
  add({ name: 'شبكة أمامية رياضية', category: 'body', brand: 'Generic', price: 1600, fits: ['كيا سيراتو'], img: 'interior' });
  add({ name: 'طقم دواسات جلد', category: 'body', brand: 'Generic', price: 650, img: 'interior' });
  add({ name: 'غطاء عجلة قيادة جلد', category: 'body', brand: 'Generic', price: 320, img: 'interior' });
  add({ name: 'فرش أرضية مطاط', category: 'body', brand: 'Generic', price: 780, img: 'interior' });
  add({ name: 'طقم مساحات زجاج', category: 'body', brand: 'Bosch', price: 450, img: 'shop' });

  // إضاءة
  add({ name: 'لمبة زينون HID 6000K', category: 'lighting', brand: 'Osram', price: 950 });
  add({ name: 'كشافات شبورة LED', category: 'lighting', brand: 'Osram', price: 1100 });
  add({ name: 'طقم لمبات داخلية LED', category: 'lighting', brand: 'Generic', price: 280, img: 'interior' });

  // ناقل حركة
  add({ name: 'زيت فتيس أوتوماتيك ATF (4 لتر)', category: 'gearbox', brand: 'Mobil', price: 2400, unit: 'جالون', featured: true });
  add({ name: 'طقم كلتش', category: 'gearbox', brand: 'Exedy', price: 5200, fits: ['ميتسوبيشي لانسر'] });
  add({ name: 'فلتر فتيس أوتوماتيك', category: 'gearbox', brand: 'Mobis', price: 780, fits: ['هيونداي إلنترا'] });
  add({ name: 'كبالن أمامي (قطعتين)', category: 'gearbox', brand: 'Aisin', price: 3100, fits: ['نيسان صني'] });

  return list;
}

function buildArticles() {
  const items = [
    {
      title: 'إزاي تفحص عربية مستعملة قبل ما تشتريها',
      cover: photo(CAR_PHOTOS.camaro, 1200, 700),
      excerpt: 'سبع خطوات بسيطة تحميك من شراء عربية فيها مشاكل مخفية، من فحص الشاسيه لحد تجربة السواقة.',
      body: [
        'قبل ما تدفع أي فلوس في عربية مستعملة، خد وقتك في الفحص. أول حاجة ابدأ بيها الشاسيه: بص على حواف الأبواب والكبوت من جوه، لو لقيت آثار لحام أو معجون يبقى فيه حادثة قديمة.',
        'بعد كده افتح الكبوت وبص على الموتور وهو بارد. دوّر العربية واسمع أي صوت غريب، وبص على لون الزيت: لو لونه لبن أو فيه رغوة يبقى فيه مشكلة في وش السلندر.',
        'جرّب العربية على طريق سريع مش بس في الشارع. جرّب الفرامل بقوة، وغيّر الغيارات، وافتح التكييف. أي رجة أو صوت في المطبات معناه عفشة محتاجة شغل.',
        'أخيراً اسأل عن تاريخ الصيانة والرخصة. عربية بصيانة موثقة أفضل بكتير من عربية شكلها حلو ومفيش لها ورق.'
      ]
    },
    {
      title: 'جدول الصيانة الدورية: إمتى تغير الزيت والفلاتر',
      cover: photo(PART_PHOTOS.oils, 1200, 700),
      excerpt: 'دليل مختصر لمواعيد تغيير الزيت والفلاتر والإطارات عشان عربيتك تعيش معاك أطول.',
      body: [
        'زيت الموتور هو أهم حاجة في الصيانة. الزيت التخليقي بيتغير كل 10 آلاف كيلو أو سنة، أيهما أقرب. الزيت المعدني كل 5 آلاف كيلو. لو بتسوق كتير في الزحمة، غيّره بدري.',
        'فلتر الزيت بيتغير مع كل تغيير زيت. فلتر الهواء كل 20 ألف كيلو، أو أكتر لو الطريق ترابي. فلتر المكيف مرة في السنة قبل الصيف عشان ريحة التكييف.',
        'فلتر البنزين كل 40 ألف كيلو، والبوجيهات كل 30-40 ألف كيلو حسب نوعها. سير الكاتينة مهم جداً: غيّره في الموعد اللي الشركة بتقوله، لأن قطعه بيكلفك أضعاف.',
        'سجل كل صيانة في دفتر أو على الموبايل. السجل ده بيرفع سعر العربية وقت البيع وبيوفر عليك مفاجآت.'
      ]
    },
    {
      title: 'علامات إن تيل الفرامل محتاج تغيير',
      cover: photo(PART_PHOTOS.brakes, 1200, 700),
      excerpt: 'صوت صفير، دواسة طويلة، أو مسافة فرملة أطول.. اعرف إمتى تروح للميكانيكي فوراً.',
      body: [
        'أشهر علامة هي صوت صفير معدني وقت الفرملة. الصوت ده بيطلع من مؤشر التآكل في التيل، ومعناه إن التيل خلص تقريباً.',
        'لو حسيت إن الدواسة بقت طويلة أو بتحتاج دوس أعمق عشان توقف، ممكن يكون فيه هواء في دورة الفرامل أو زيت ناقص. ده خطر ومحتاج فحص فوري.',
        'بص على التيل نفسه: لو سمكه أقل من 3 مللي، غيّره. وبص على الهوب: أي خدوش عميقة أو تمويج معناه إن الهوب محتاج خراطة أو تغيير.',
        'غيّر التيل أمامي وخلفي في نفس الوقت لو الاتنين قريبين من الخلاص، واستخدم نوع كويس. الفرامل مش مكان توفر فيه.'
      ]
    },
    {
      title: 'الإطارات: إمتى تغيرها وإزاي تحافظ عليها',
      cover: photo(PART_PHOTOS.tires, 1200, 700),
      excerpt: 'ضغط الهواء، عمق النقشة، وتاريخ الصنع.. حاجات صغيرة بتفرق في الأمان والاستهلاك.',
      body: [
        'افحص ضغط الهواء كل أسبوعين وانت العربية باردة. الضغط الصح مكتوب على استيكر في باب السواق أو في كتالوج العربية. ضغط أقل من اللازم بيزود استهلاك البنزين وبيأكل الإطار من الجوانب.',
        'عمق النقشة مهم: حط عملة معدنية في النقشة، لو النقشة أقل من 1.6 مللي يبقى الإطار خلص. كمان بص على تاريخ الصنع المكتوب على الجنب (أربع أرقام: أسبوع وسنة). إطار أقدم من 5-6 سنين بيتغير حتى لو شكله سليم.',
        'لف الإطارات كل 10 آلاف كيلو عشان التآكل يبقى متساوي. ولو لقيت إطار فيه انتفاخ على الجنب، غيّره فوراً ومتسوقش عليه.',
        'الترصيص والزوايا مرة في السنة بيوفروا عليك تآكل غير متساوي واهتزاز في الدركسيون.'
      ]
    },
    {
      title: 'البطارية: أسباب إنها تفصل وإزاي تتصرف',
      cover: photo(PART_PHOTOS.electrical, 1200, 700),
      excerpt: 'العربية مش بتدور الصبح؟ اعرف أسباب المشكلة وإزاي تفرق بين بطارية ودينامو.',
      body: [
        'لو العربية بتتأخر في الدوارة أو الأنوار بتبهت وانت بتدور، البطارية على وش خلاص. متوسط عمر البطارية من 2 لـ 4 سنين حسب الجو والاستخدام.',
        'افحص أطراف البطارية: أي أملاح بيضاء أو صدأ بيتنضف بفرشاة ومية دافية وبعدها شحم خفيف. كمان اتأكد إن الأطراف مربوطة كويس.',
        'لو البطارية جديدة وبتفصل، المشكلة ممكن تكون في الدينامو مش بيشحن. قيس الفولت وانت مدور: لازم يكون بين 13.8 و 14.4 فولت. أقل من كده يبقى الدينامو محتاج فحص.',
        'في الحر بتاع مصر، البطارية بتتعب أسرع. لو مسافر فترة طويلة، افصل الطرف السالب أو خلي حد يدور العربية كل أسبوع.'
      ]
    },
    {
      title: 'تكييف العربية: صيانة بسيطة قبل الصيف',
      cover: photo(PART_PHOTOS.ac, 1200, 700),
      excerpt: 'تكييف ضعيف؟ غالباً مش محتاج تغيير كمبروسر. ابدأ بالخطوات البسيطة دي.',
      body: [
        'أول حاجة: فلتر المكيف. لو مسدود، الهوا بيقل والتكييف بيبقى ضعيف. بيتغير في دقايق وبسعر بسيط.',
        'بعد كده بص على كمية الفريون. النقص البسيط بيتعرف عليه من خلال فحص الضغط. لو الفريون ناقص باستمرار، يبقى فيه تسريب محتاج يتحدد.',
        'نضّف الردياتير والكوندنسر من التراب والحشرات بمية بضغط خفيف. التكييف بيشتغل أحسن لما الهوا يعدي بسهولة.',
        'شغّل التكييف مرة كل أسبوع في الشتا لمدة 10 دقايق عشان الزيت يلف في الدورة والجوانات متجفش.'
      ]
    }
  ];
  return items.map((a, i) => ({
    id: i + 1,
    slug: slugify(a.title),
    title: a.title,
    excerpt: a.excerpt,
    body: a.body,
    cover: a.cover,
    author: 'فريق Car Agency',
    publishedAt: daysAgo(20 + i * 6),
    views: 120 + i * 47
  }));
}

module.exports = function seed() {
  const { salt, hash } = hashPassword(config.adminPassword);
  return {
    version: 1,
    settings: {
      siteName: 'Car Agency',
      tagline: 'عربيات وقطع غيار أصلية',
      heroTitle: 'عربيتك الجديدة بتبدأ من هنا',
      heroSubtitle: 'اختار من عربيات مفحوصة بالكامل، أو دوّر على قطع الغيار الأصلية اللي محتاجها لعربيتك، وكل حاجة بضمان.',
      heroVideo: '/video/hero.mp4',
      heroPoster: '/video/hero-poster.jpg',
      phone: '+201155186255',
      whatsapp: '+201155186255',
      email: 'mostvfv147852@gmail.com',
      address: 'القاهرة، مصر',
      workingHours: 'السبت - الخميس، من 10 ص لـ 8 م',
      instagram: '',
      facebook: '',
      aboutText: 'Car Agency مكان واحد تلاقي فيه عربيات مفحوصة وقطع غيار أصلية بضمان. بنشتري ونبيع العربيات المستعملة، وبنجهز قطع الغيار لكل الماركات الشائعة في مصر، وبنوفر تركيب وخدمة ما بعد البيع.',
      deliveryNote: 'التوصيل داخل القاهرة والجيزة، والدفع عند الاستلام أو تحويل بنكي.'
    },
    admin: {
      name: 'مصطفى',
      email: config.adminEmail,
      salt: salt,
      hash: hash,
      createdAt: new Date().toISOString()
    },
    categories: CATEGORIES,
    cars: buildCars(),
    parts: buildParts(),
    articles: buildArticles(),
    messages: [],
    orders: []
  };
};
