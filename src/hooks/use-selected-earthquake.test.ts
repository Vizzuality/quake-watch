import { describe, expect, it } from 'vitest';

import type { Earthquake } from '@/lib/earthquakes/types';

import { getEarthquakesWithSelected, getSelectedEarthquake } from './use-selected-earthquake';

function getEarthquake(id: string, source: Earthquake['source'] = 'usgs'): Earthquake {
  return {
    id,
    source,
    magnitude: 5.7,
    magnitudeType: 'mww',
    place: 'Rat Islands',
    time: 0,
    latitude: 52.35,
    longitude: 178.2,
    depthKm: 146,
    url: '',
  };
}

describe('getSelectedEarthquake', () => {
  const listed = getEarthquake('us1');

  it('prefers the listed Earthquake over its detail', () => {
    expect(getSelectedEarthquake([listed], 'usgs:us1', getEarthquake('us1'))).toBe(listed);
  });

  it('falls back to the detail of an Earthquake outside the list', () => {
    const detail = getEarthquake('us2');
    expect(getSelectedEarthquake([listed], 'usgs:us2', detail)).toBe(detail);
  });

  it('finds the listed Earthquake when the catalogue renamed the linked id', () => {
    expect(getSelectedEarthquake([listed], 'usgs:old1', getEarthquake('us1'))).toBe(listed);
  });

  it('does not confuse the same id in another catalogue', () => {
    expect(getSelectedEarthquake([listed], 'emsc:us1', null)).toBeUndefined();
  });

  it('selects nothing without a linked or a known Earthquake', () => {
    expect(getSelectedEarthquake([listed], undefined, getEarthquake('us1'))).toBeUndefined();
    expect(getSelectedEarthquake([listed], 'usgs:us2', null)).toBeUndefined();
  });
});

describe('getEarthquakesWithSelected', () => {
  const list = [getEarthquake('us1')];

  it('adds a selected Earthquake missing from the list', () => {
    const selected = getEarthquake('us2');
    expect(getEarthquakesWithSelected(list, selected)).toEqual([...list, selected]);
  });

  it('keeps the same list when there is nothing to add', () => {
    expect(getEarthquakesWithSelected(list, list[0])).toBe(list);
    expect(getEarthquakesWithSelected(list, undefined)).toBe(list);
  });
});
