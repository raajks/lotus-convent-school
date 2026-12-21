import { useEffect, useState } from 'react';
import { apiRequest } from './api';
import { FeeStructure, GalleryPhoto, Notice } from '../types';

export interface PublicHomeData {
  stats: {
    students: number;
    teachers: number;
    classes: string;
    villagesCovered: string;
  };
  notices: Notice[];
  gallery: GalleryPhoto[];
  feeStructures: FeeStructure[];
}

export const FALLBACK_GALLERY: GalleryPhoto[] = [
  {
    _id: 'fallback-1',
    title: 'Lotus Convent School Main Campus',
    category: 'Campus & Building',
    imageUrl: '/images/campus-building.jpg',
    description: 'Bambawar (Dujana), Greater Noida main academic building.',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'fallback-2',
    title: 'Interactive Smart Classroom',
    category: 'Classrooms & Labs',
    imageUrl: '/images/smart-classroom.jpg',
    description: 'Digital smart-board classes from Nursery to Class 8.',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'fallback-3',
    title: 'Science & Computer Labs',
    category: 'Classrooms & Labs',
    imageUrl: '/images/science-computer-lab.jpg',
    description: 'Modern lab infrastructure for practical excellence.',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'fallback-4',
    title: 'Annual Function — Lotus Utsav',
    category: 'Annual Function',
    imageUrl: '/images/annual-function.jpg',
    description: 'Cultural celebrations and student performances.',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'fallback-5',
    title: 'Sports Ground & Athletics Track',
    category: 'Sports & Activities',
    imageUrl: '/images/sports-ground.jpg',
    description: 'Outdoor athletics, football, cricket, and morning PT.',
    createdAt: new Date().toISOString(),
  },
];

const CACHE_TTL_MS = 60_000;
let cachedHomeData: PublicHomeData | null = null;
let cachedAt = 0;
let inflightPromise: Promise<PublicHomeData> | null = null;

function fetchHomeDataShared(): Promise<PublicHomeData> {
  const now = Date.now();
  if (cachedHomeData && now - cachedAt < CACHE_TTL_MS) {
    return Promise.resolve(cachedHomeData);
  }
  if (!inflightPromise) {
    inflightPromise = apiRequest<PublicHomeData>('/public/home-data')
      .then((res) => {
        cachedHomeData = res;
        cachedAt = Date.now();
        return res;
      })
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

export function usePublicHomeData() {
  const isFresh = Boolean(cachedHomeData && Date.now() - cachedAt < CACHE_TTL_MS);
  const [data, setData] = useState<PublicHomeData | null>(() => (isFresh ? cachedHomeData : null));
  const [loading, setLoading] = useState(!isFresh);

  useEffect(() => {
    let active = true;
    fetchHomeDataShared()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return {
    data,
    loading,
    gallery: data?.gallery?.length ? data.gallery : FALLBACK_GALLERY,
  };
}
