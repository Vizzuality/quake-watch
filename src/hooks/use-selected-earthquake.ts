import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getQuakeKey } from '@/containers/globe/use-hovered-quake';
import {
  earthquakeDetailQueryOptions,
  getDetailEarthquake,
} from '@/lib/earthquakes/details/query-options';
import type { Earthquake } from '@/lib/earthquakes/types';

function getListedEarthquake(
  earthquakes: readonly Earthquake[],
  key: string,
): Earthquake | undefined {
  return earthquakes.find((earthquake) => getQuakeKey(earthquake) === key);
}

/** A catalogue can rename an Earthquake, so its detail may carry another id than the linked one. */
export function getSelectedEarthquake(
  earthquakes: readonly Earthquake[],
  quake: string | undefined,
  detail: Earthquake | null,
): Earthquake | undefined {
  if (quake === undefined) return undefined;
  const listed = getListedEarthquake(earthquakes, quake);
  if (listed || !detail) return listed;
  return getListedEarthquake(earthquakes, getQuakeKey(detail)) ?? detail;
}

export function getEarthquakesWithSelected(
  earthquakes: readonly Earthquake[],
  selected: Earthquake | undefined,
): readonly Earthquake[] {
  if (!selected || earthquakes.includes(selected)) return earthquakes;
  return [...earthquakes, selected];
}

export function useSelectedEarthquake(
  earthquakes: readonly Earthquake[],
  quake: string | undefined,
): Earthquake | undefined {
  const { data } = useQuery({
    ...earthquakeDetailQueryOptions(quake ?? ''),
    enabled: quake !== undefined,
  });
  const detail = getDetailEarthquake(data ?? null);
  return useMemo(
    () => getSelectedEarthquake(earthquakes, quake, detail),
    [earthquakes, quake, detail],
  );
}
