import { DESTINATIONS_PART_1 } from './destinationsPart1';
import { DESTINATIONS_PART_2 } from './destinationsPart2';
import type { Destination } from '../types';

export const DESTINATIONS: Destination[] = [
  ...DESTINATIONS_PART_1,
  ...DESTINATIONS_PART_2,
];

export function getDestination(id: number): Destination {
  return DESTINATIONS.find((d) => d.id === id) || DESTINATIONS[0];
}
