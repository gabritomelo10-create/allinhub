// Conteúdo editável do site.
// Preencha os contatos e os botões aparecem sozinhos na seção final e no rodapé.
export const CONTACT = {
  whatsapp: '5592991218255',   // só números, com DDI e DDD. Ex.: 5592999999999
  instagram: 'allinclub',  // sem @. Perfil do ALL IN Club, até o Hub ter o seu
  instagramNome: 'ALL IN Club',
  email: '',
  endereco: 'Arena Mall, Av. Pedro Teixeira, 3077, Flores',   // rua, número e bairro
  lat: -3.0853389, lng: -60.026001,
  mapa: 'https://www.google.com/maps/place/Arena+Mall/@-3.0853389,-60.026001,17z/data=!3m1!4b1!4m6!3m5!1s0x926c1a9ffdad1b43:0x58b7911d1bd8b762!8m2!3d-3.0853389!4d-60.026001',
};

// Eventos na ordem em que aparecem. "photo" é opcional. "wide" deixa o cartão largo e "more" são fotos extras do mesmo evento. "focus" (0 a 1) é o ponto que fica no centro da tela em pé da plenária.
export const EVENTS = [
  { date: 'Dezembro de 2026', title: 'Imersão ALL IN Club', text: 'No ALL IN HUB: encontro de fim de ano dos membros do ALL IN Club.', photo: 'assets/evento-imersao-club-1.jpg', more: ['assets/evento-imersao-club-2.jpg', 'assets/evento-imersao-club-3.jpg', 'assets/evento-imersao-club-4.jpg'], focus: 0.37, wide: true },
  { date: '25 de novembro de 2026', title: 'ALL IN Food Summit', text: 'No ALL IN HUB: gestão, experiência e delivery para quem vive de alimentação, com troféus de crescimento e engajamento.', photo: 'assets/evento-food-summit-1.jpg', more: ['assets/evento-food-summit-2.jpg', 'assets/evento-food-summit-3.jpg', 'assets/evento-food-summit-4.jpg', 'assets/evento-food-summit-5.jpg'], wide: true },
  { date: 'Novembro de 2026', title: 'Imersão ALL IN Food', text: 'No ALL IN HUB: dia de imersão com os membros do ALL IN Food.', photo: 'assets/evento-food-imersao-1.jpg', more: ['assets/evento-food-imersao-2.jpg', 'assets/evento-food-imersao-3.jpg'], focus: 0.72, wide: true },
  { date: '18 de dezembro de 2025', title: 'Masterclass ALL IN Club', text: 'Lucro em pauta, com Ícaro, Luis e Roberta.', photo: 'assets/evento-dez25.jpg' },
  { date: '27 de novembro de 2025', title: 'Masterclass ALL IN Club', text: 'Sessão com Ícaro e Luis para os membros.', tone: 'green' },
  { date: '23 de outubro de 2025', title: 'Masterclass ALL IN Club', text: 'Sessão conduzida por Ícaro.', tone: 'dark' },
  { date: '9 de outubro de 2025', title: 'Masterclass ALL IN Club', text: 'Sessão com Luis e Roberta para os membros.', photo: 'assets/evento-out25.jpg' },
  { date: '29 de maio de 2025', title: 'Masterclass ALL IN Club', text: 'Sessão conduzida por Luis.', tone: 'green' },
];

// Pontos de referência: nome, detalhe, distância em linha reta, posição no mapa em % (null = fora do mapa)
export const PLACES = [
  ['Arena da Amazônia', 'O estádio, do outro lado da Av. Constantino Nery', '130 m', 45.16, 36.84],
  ['Centro de Convenções Vasco Vasquez', 'Na mesma avenida', '200 m', 46.55, 54.3],
  ['Estação Arena', 'Ônibus, na Av. Constantino Nery', '440 m', 54.19, 18.47],
  ['Arena Amadeu Teixeira', 'Ginásio, na Av. Lóris Cordovil', '470 m', 46.6, 23.6],
  ['Sambódromo', 'Depois da Arena da Amazônia', '480 m', 32.82, 40.75],
  ['Vila Olímpica', 'Na mesma avenida', '600 m', 10.11, 44.06],
  ['Amazonas Shopping', 'Na Av. Djalma Batista', '1 km', null, null],
  ['Rodoviária de Manaus', 'Seguindo pela Av. Constantino Nery', '1,2 km', null, null],
];
