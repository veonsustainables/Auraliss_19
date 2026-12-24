/** Names, navigation and contact details used on every page. Text marked DRAFT is ours to replace. */
import { products, services, type Offer } from './catalogue';

export interface NavItem {
  label: string;
  href: string;
  note?: string;
  children?: NavItem[];
}

export const site = {
  name: 'AURALISS',
  /** DRAFT. Two other options: "Machines that know what comes next" and "Try it on the twin first". */
  slogan: 'From factory floor to final decision',
  /** The same slogan, broken into lines for the first screen. */
  sloganLines: ['From factory', 'floor to final', 'decision'],
  description:
    'AURALISS brings live data from the machines a factory already owns to a phone and a web dashboard, and builds digital twins from it.', // DRAFT
};

const entry = ({ name, href, kind }: Offer): NavItem => ({ label: name, href, note: kind });

export const nav: NavItem[] = [
  { label: 'Home', href: '/' },
  {
    label: 'Services',
    href: '/services',
    children: services.map(entry),
  },
  {
    label: 'Products',
    href: '/products',
    children: products.map(entry),
  },
  { label: 'Agents', href: '/agents' },
  { label: 'Research', href: '/research' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

/** PLACEHOLDERS: replace the value when you have the real detail. */
export const contactDetails = [
  { label: 'Email', value: 'Placeholder: email address' },
  { label: 'Phone', value: 'Placeholder: phone number' },
  { label: 'Address', value: 'Placeholder: office address' },
];
