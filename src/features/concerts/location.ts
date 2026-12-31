import { venue } from '../../data/venue.ts';
import type { Concert } from './concerts.ts';

type Address = NonNullable<Concert['address']>;

const petruskircheAddress = {
  street: venue.address.street,
  zip: venue.address.postalCode,
  city: venue.address.city
};

export const isPetruskircheName = (name?: string) =>
  /^(?:konzertkirche\s+)?petruskirche(?:(?:,\s*|\s+)kiel(?:[-\s]+wik)?)?$/i.test(name ?? '');

const streetKey = (street: string) =>
  street
    .toLowerCase()
    .replaceAll(/\s+/g, ' ')
    .replace(/\bstr(?:aße|asse|\.)?(?=\s|$)/, 'straße');

export function isPetruskircheAddress({ street, zip, city }: Address = {}) {
  return (
    (!street || streetKey(street) === streetKey(petruskircheAddress.street)) &&
    (!zip || zip === petruskircheAddress.zip) &&
    (!city || /^kiel(?:[-\s]+wik)?$/i.test(city))
  );
}

export function resolveConcertAddress(
  location: string,
  addressName: string | undefined,
  address: Address
) {
  const isPetruskirche = isPetruskircheName(location);
  const matches = addressName
    ? location.toLowerCase() === addressName.toLowerCase() ||
      (isPetruskirche && isPetruskircheName(addressName))
    : isPetruskirche;
  // Do not mix addresses of different venues, or fill an alternate address with Kiel data.
  if (!matches) return undefined;
  if (isPetruskirche && isPetruskircheAddress(address)) {
    return {
      street: address.street ?? petruskircheAddress.street,
      zip: address.zip ?? petruskircheAddress.zip,
      city: address.city ?? petruskircheAddress.city
    };
  }
  return Object.values(address).some(Boolean) ? address : undefined;
}
