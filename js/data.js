// Conteúdo editável do site.
// Preencha os contatos e os botões aparecem sozinhos na seção final e no rodapé.
export const CONTACT = {
  whatsapp: '5592991218255',   // só números, com DDI e DDD. Ex.: 5592999999999
  instagram: 'allinclub',  // sem @. Perfil do ALL IN Club, até o Hub ter o seu
  instagramNome: 'ALL IN Club',
  email: '',
  endereco: 'Arena Mall, Av. Pedro Teixeira, 3077, Flores',   // rua, número e bairro
  lat: -3.0853389, lng: -60.026001,
  lugar: '0x926c1a9ffdad1b43:0x58b7911d1bd8b762', // código do Arena Mall no Google Maps
  mapa: 'https://www.google.com/maps/place/Arena+Mall/@-3.0853389,-60.026001,17z/data=!3m1!4b1!4m6!3m5!1s0x926c1a9ffdad1b43:0x58b7911d1bd8b762!8m2!3d-3.0853389!4d-60.026001',
};

// Eventos na ordem em que aparecem no mural.
// "fotos" são [arquivo, descrição, proporção do quadro (largura ÷ altura), parte da foto que fica visível].
export const EVENTS = [
  { date: 'Dezembro de 2026', title: 'Imersão ALL IN Club', text: 'Encontro de fim de ano dos membros do ALL IN Club, com mesas redondas e telão de ponta a ponta.',
    fotos: [['assets/galeria-club-4.jpg', 'Público em mesas redondas e palestrante em frente ao telão de LED', 2.15, '50% 62%'], ['assets/galeria-club-5.jpg', 'Auditório montado com mesas redondas, com o telão dando as boas-vindas', 2.1, '50% 22%'], ['assets/galeria-club-6.jpg', 'Auditório cheio, visto ao lado do palco de madeira', 1.8, '50% 62%'], ['assets/galeria-club-1.jpg', 'Palestrante no palco, em frente ao telão de LED', 1.95, '50% 100%']] },
  { date: '25 de novembro de 2026', title: 'ALL IN Food Summit', text: 'Gestão, experiência e delivery para quem vive de alimentação, com troféus de crescimento e engajamento.',
    fotos: [['assets/galeria-summit-2.jpg', 'Cinco pessoas no palco do ALL IN Food Summit', 1.75, '50% 100%'], ['assets/galeria-summit-4.jpg', 'Participantes conversam no intervalo', 1.2, '85% 50%'], ['assets/galeria-summit-1.jpg', 'Painel no palco com a plateia à frente', 1.85, '50% 40%'], ['assets/galeria-summit-3.jpg', 'Palestrante em frente ao telão', 1.4, '60% 50%']] },
  { date: 'Novembro de 2026', title: 'Imersão ALL IN Food', text: 'Dia de imersão com os membros do ALL IN Food.',
    fotos: [['assets/galeria-imersao-food-1.jpg', 'Três pessoas no palco, em frente ao telão de LED', 1.6, '50% 30%'], ['assets/galeria-imersao-food-2.jpg', 'Participantes falam ao microfone', 1.2, '35% 50%']] },
];

// Pontos de referência: nome, detalhe, distância em linha reta (o nome também serve para traçar o caminho no Google Maps)
export const PLACES = [
  ['Centro de Convenções Vasco Vasquez', 'Na mesma avenida', '200 m'],
  ['Estação Arena', 'Ônibus, na Av. Constantino Nery', '440 m'],
  ['Amazonas Shopping', 'Na Av. Djalma Batista', '1 km'],
];
