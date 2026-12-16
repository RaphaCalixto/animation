export type MediaMedium = 'Série' | 'Filme' | 'Anime' | 'Jogo' | 'Livro';

export interface MediaCover {
  id: number;
  src: string;
  title: string;
  medium: MediaMedium;
  year: string;
  subtitle: string;
  accent: string;
}

export const COVERS: MediaCover[] = [
  {
    id: 1,
    src: '/covers/1.jpg',
    title: 'Sinal Zero',
    medium: 'Série',
    year: '2026',
    subtitle: 'Sci-Fi Neo-Noir · 8 episódios',
    accent: '#ff8c3b',
  },
  {
    id: 2,
    src: '/covers/2.jpg',
    title: 'Horizonte de Sal',
    medium: 'Filme',
    year: '2025',
    subtitle: 'Cinema Autoral · 134 min',
    accent: '#c83e5d',
  },
  {
    id: 3,
    src: '/covers/3.jpg',
    title: 'Kaze no Kiroku',
    medium: 'Anime',
    year: '2026',
    subtitle: 'Longa-metragem · 118 min',
    accent: '#38b59a',
  },
  {
    id: 4,
    src: '/covers/4.jpg',
    title: 'Cinzas do Eclipse',
    medium: 'Jogo',
    year: '2026',
    subtitle: 'RPG Dark Fantasy · Edição Colecionador',
    accent: '#e2a33a',
  },
  {
    id: 5,
    src: '/covers/5.jpg',
    title: 'A Geometria do Silêncio',
    medium: 'Livro',
    year: '2025',
    subtitle: 'Edição Suíça Capa Dura · 312 págs.',
    accent: '#d93829',
  },
  {
    id: 6,
    src: '/covers/6.jpg',
    title: 'Maré Nocturna',
    medium: 'Série',
    year: '2025',
    subtitle: 'Suspense Nórdico · Temporada 02',
    accent: '#548c99',
  },
  {
    id: 7,
    src: '/covers/7.jpg',
    title: 'Protocolo Akatsuki',
    medium: 'Anime',
    year: '1994',
    subtitle: 'OVA Sci-Fi Retrô · Remaster 4K',
    accent: '#d93b9e',
  },
  {
    id: 8,
    src: '/covers/8.jpg',
    title: 'Veludo & Mercúrio',
    medium: 'Filme',
    year: '2026',
    subtitle: 'Thriller Neo-Noir · Seleção Oficial',
    accent: '#28a97a',
  },
  {
    id: 9,
    src: '/covers/9.jpg',
    title: 'Odisseia de Vidro',
    medium: 'Jogo',
    year: '2026',
    subtitle: 'Aventura Surreal Indie · Trilha Original',
    accent: '#f08a4b',
  },
];
