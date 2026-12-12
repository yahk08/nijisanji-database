export type Page = 'home' | 'livers' | 'profile' | 'settings' | 'outfits' | 'music' | 'covers';

export type Go = (page: Page, id?: string) => void;

export function routeFor(page: Page, id?: string) {
  return page === 'profile' && id ? `#/liver/${id}` : `#/${page}`;
}

export function readRoute() {
  const match = location.hash.match(/^#\/liver\/([\w-]+)$/);
  return match ? {
    page: 'profile' as Page,
    id: match[1]
  } : {
    page: (['home', 'livers', 'settings', 'outfits', 'music', 'covers'].includes(location.hash.slice(2)) ? location.hash.slice(2) : 'home') as Page,
    id: null
  };
}
