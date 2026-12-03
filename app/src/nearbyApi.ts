import { api } from './api';

export type Species = 'CAT' | 'DOG';

export interface NearbyPet {
  id: number;
  shelter: { id: number; name: string };
  name: string;
  species: Species;
  ageMonths?: number;
  description?: string;
  photoUrl?: string;
  status: 'AVAILABLE' | 'ADOPTED';
  distanceMiles: number;
}

export interface NearbyPage {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: NearbyPet[];
}

// Offline demo data based on Animal Friends Rescue Project's public adoptable-cat
// listings. The live page is powered by an embedded Shelterluv widget, so these
// records keep the local demo usable while the API is unavailable.
export const ANIMAL_FRIENDS_CATS: NearbyPet[] = [
  {
    id: 9001,
    shelter: { id: 900, name: 'Animal Friends Rescue Project' },
    name: 'Merengue',
    species: 'CAT',
    ageMonths: 18,
    description: 'A petite pastel calico with a playful personality who is ready for a special companion.',
    status: 'AVAILABLE',
    distanceMiles: 1,
  },
  {
    id: 9002,
    shelter: { id: 900, name: 'Animal Friends Rescue Project' },
    name: 'Earl Grey',
    species: 'CAT',
    ageMonths: 24,
    description: 'A patient and charming cat looking for a loving home.',
    status: 'AVAILABLE',
    distanceMiles: 4,
  },
  {
    id: 9003,
    shelter: { id: 900, name: 'Animal Friends Rescue Project' },
    name: 'Cinderella',
    species: 'CAT',
    ageMonths: 8,
    description: 'A tiny cat with plenty of playful energy who is waiting for a forever home.',
    status: 'AVAILABLE',
    distanceMiles: 7,
  },
];

function offlineCats(zip: string, distance: number, page: number, size: number): NearbyPage {
  const matching = ANIMAL_FRIENDS_CATS.filter((pet) => pet.distanceMiles <= distance);
  const start = page * size;
  return {
    page,
    size,
    totalElements: matching.length,
    totalPages: matching.length ? Math.ceil(matching.length / size) : 0,
    content: matching.slice(start, start + size),
  };
}

export async function getNearbyPets(zip: string, distance: number, species?: Species, page = 0, size = 10): Promise<NearbyPage> {
  const params = new URLSearchParams({ zip, distance: String(distance), page: String(page), size: String(size) });
  if (species) params.set('species', species);
  try {
    const result = await api<NearbyPage>(`/posts/nearby?${params.toString()}`);
    // Keep the demo populated when the API is healthy but has no seed listings.
    return page === 0 && result.content.length === 0 ? offlineCats(zip, distance, page, size) : result;
  } catch {
    // Keep the local demo usable when the API/database is offline.
    return offlineCats(zip, distance, page, size);
  }
}
