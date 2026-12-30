// Which town is open. Set once, before the map is built.
export let DIR = '', NAME = '';
export const open = (slug, name, at = 'towns/') => { DIR = `${at}${slug}/`; NAME = name; };
