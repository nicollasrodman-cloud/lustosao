export const BUSINESS = {
  whatsapp: '5594991572211',
  phoneLabel: '(94) 99157-2211',
  address: 'O Posto Lustosão, após o aeroporto, 500 m após a entrada · BR-230, R. do Aeroporto, Jardim Vitória, Marabá - PA, 68501-660',
  mapQuery: 'O Posto Lustosão, BR-230, Rua do Aeroporto, Jardim Vitória, Marabá - PA, 68501-660',
  hours: ['Segunda a sexta · 08h às 18h', 'Sábado · 08h às 12h'],
  instagram: 'https://www.instagram.com/lustosao_veiculos/',
};

export const VEHICLES: Array<{ id: string; brand: string; brandLogo: string; model: string; year: string; km: string; price: string; type: string; image: string; alt: string }> = [];

import { DELIVERY_PHOTO } from './deliveryPhoto';
import { DELIVERY_PHOTO_NEW } from './deliveryPhotoNew';
import { DELIVERY_PHOTO_RAM_BRANCA } from './deliveryPhotoRamBranca';
import { DELIVERY_PHOTO_RAM_CINZA } from './deliveryPhotoRamCinza';

export const DELIVERY_IMAGES = [
  { uri: DELIVERY_PHOTO, alt: 'Entrega de veículo na Lustosão Veículos em Marabá' },
  { uri: DELIVERY_PHOTO_NEW, alt: 'Entrega de um Fiat com laço vermelho na Lustosão Veículos' },
  { uri: DELIVERY_PHOTO_RAM_BRANCA, alt: 'Entrega de uma RAM branca na Lustosão Veículos' },
  { uri: DELIVERY_PHOTO_RAM_CINZA, alt: 'Entrega de uma RAM cinza na Lustosão Veículos' },
];

export const HERO_IMAGES = [
  '/images/lustosao-loja-1.jpg',
  '/images/lustosao-fachada-nova.jpg',
];

