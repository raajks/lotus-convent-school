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
    description: 'Digital smart-board classes from Nursery to Class 12.',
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

export function usePublicHomeData() {
  const [data, setData] = useState<PublicHomeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<PublicHomeData>('/public/home-data')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return {
    data,
    loading,
    gallery: data?.gallery?.length ? data.gallery : FALLBACK_GALLERY,
  };
}
