// Contenido editable del sitio: contacto, productos y precios de renta.
export const BUSINESS = {
  phone: '528281011131',
  phoneLabel: '+52 828 101 1131',
  timeZone: 'America/Monterrey',
  open: 8, close: 18, closedDays: [0], // 0 = domingo
};

export const PRODUCTS = [
  {
    id: 'malla',
    name: 'Malla sombra con estructura rolada',
    short: 'Arcos de acero curvados y malla tensada para cubrir cocheras, patios, canchas y áreas de trabajo.',
    long: 'El tubo se rola para formar un arco de una sola curva. Los arcos se arman en celosía, se atornillan a postes anclados al piso y ya llevan soldados los ganchos y los tornillos. La malla se coloca por encima, con la bastilla sobre los tornillos, y se tensa con un cable de acero inoxidable.',
    points: ['Arco rolado que reparte la carga', 'Protección UV', 'Tensada con cable de acero inoxidable'],
    specs: [
      ['Estructura', 'Tubo de acero galvanizado, arcos rolados en celosía'],
      ['Cubierta', 'Malla sombra con protección UV'],
      ['Tensado', 'Cable de acero inoxidable en la bastilla, a un gancho en cada esquina'],
      ['Sujeción', 'Ganchos y tornillos soldados a la estructura, un tornillo cada 50 cm'],
      ['Anclaje', 'Placa base atornillada a dado de concreto'],
      ['Medidas', 'A la medida del espacio'],
    ],
    images: [
      ['@malla-alberca', 'Malla sombra con arcos rolados sobre una alberca'],
      ['@malla-terraza', 'Malla sombra tensada junto a una casa, vista desde abajo'],
      ['@malla-restaurante', 'Malla sombra curva sobre el estacionamiento de un restaurante'],
      ['@malla-cuatro-puntas', 'Malla sombra con dos arcos cruzados y cuatro postes'],
      ['malla-2', 'Detalle: la bastilla colocada sobre los tornillos soldados, con el cable en el gancho de la esquina'],
      ['malla-3', 'Despiece: dados, postes, arcos con ganchos y tornillos soldados, largueros y malla'],
    ],
    message: 'Hola, me interesa cotizar una malla sombra con estructura rolada',
    dims: ['Ancho', 'Largo'],
    in3d: true,
  },
  {
    id: 'trailer',
    name: 'Lonas para tráiler tipo encortinadas',
    short: 'Cortina lateral corrediza para cargar y descargar por los costados.',
    long: 'La cortina cuelga de carretillas que corren sobre un riel superior: se recorre a mano, se pliega en un extremo y se tensa abajo con hebillas. Hecha para uso rudo diario en carretera.',
    points: ['Uso rudo', 'Riel con sistema corredizo', 'Sellado de alta resistencia'],
    specs: [
      ['Material', 'Lona de PVC para uso rudo'],
      ['Sistema', 'Corredizo, con carretillas sobre riel superior'],
      ['Uniones', 'Sellado de alta resistencia'],
      ['Tensado', 'Correas verticales con hebilla en la parte baja'],
      ['Medidas', 'Según la caja o plataforma'],
    ],
    images: [
      ['trailer-1', 'Tráiler con cortina lateral amarilla abierta a la mitad'],
      ['trailer-2', 'Correas y hebillas que tensan la cortina'],
      ['trailer-3', 'Cortina plegada sobre el riel superior'],
    ],
    message: 'Hola, me interesa cotizar una lona para tráiler tipo encortinada',
    dims: ['Largo', 'Alto'],
  },
  {
    id: 'cortina',
    name: 'Cortinas para exteriores con ventana',
    short: 'Lona impermeable con ventana transparente para terrazas, negocios y patios.',
    long: 'Cierra la terraza cuando llueve o hace viento sin perder la vista ni la luz. Se enrolla hacia arriba cuando no la necesitas y se fija abajo con correas.',
    points: ['Lona impermeable', 'Ventana de PVC cristal', 'Se enrolla cuando no se usa'],
    specs: [
      ['Material', 'Lona impermeable'],
      ['Ventana', 'PVC cristal transparente con marco reforzado'],
      ['Operación', 'Enrollable hacia arriba'],
      ['Ideal para', 'Terrazas, negocios y patios'],
      ['Medidas', 'A la medida de cada claro'],
    ],
    images: [
      ['@cortinas-ventana', 'Cortinas blancas con ventana transparente en los arcos de un salón'],
      ['@cortinas-terraza', 'Cortinas beige cerrando una terraza'],
      ['cortina-1', 'Terraza con dos cortinas rojas, una abajo y otra enrollada a la mitad'],
      ['cortina-3', 'Cortina enrollada a media altura'],
    ],
    message: 'Hola, me interesa cotizar una cortina para exteriores con ventana',
    dims: ['Ancho', 'Alto'],
    in3d: true,
  },
];

// Galería de trabajos. Las fotos están en public/trabajos (nombre.webp y nombre-m.webp).
export const WORKS = [
  ['malla-alberca', 'Malla sombra rolada sobre alberca', 'wide tall'],
  ['toldo-piramide', 'Toldo con punta de pirámide', 'tall'],
  ['malla-restaurante', 'Malla sombra para estacionamiento de restaurante', ''],
  ['cortinas-ventana', 'Cortinas con ventana transparente', ''],
  ['malla-terraza', 'Malla sombra para terraza', ''],
  ['malla-cuatro-puntas', 'Malla sombra de arcos cruzados', ''],
  ['toldo-largo', 'Toldo largo de dos puntas', 'wide'],
  ['techo-salon-eventos', 'Techo de lona para salón de eventos', ''],
  ['cortinas-terraza', 'Cortinas para terraza', ''],
  ['toldo-patio-industrial', 'Toldo en patio de maniobras', ''],
  ['malla-casa-campo', 'Malla sombra en casa de campo', ''],
];

export const TENTS = [
  { id: '5x5', w: 5, l: 5, price: 1000 },
  { id: '5x10', w: 5, l: 10, price: 2000 },
  { id: '6x6', w: 6, l: 6, price: 1200 },
  { id: '6x12', w: 6, l: 12, price: 2500 },
];

export const COOLER = { name: 'Enfriador para exteriores Frikko', price: 1000 };

// El flete no está incluido en los precios de renta; se cotiza según el lugar.
export const FREIGHT = '+ flete según ubicación';

export const money = (n) => `$${n.toLocaleString('en-US')}`;
export const wa = (text) => `https://wa.me/${BUSINESS.phone}?text=${encodeURIComponent(text)}`;
