// The written explanation of every setting and field, and the pictures of its values.
// explain/settings.json and explain/blocks-*.json: { <group id or block path>: { <field id>: { what, options, where, when, tip } } }
// explain/shared.json: { <field id>: … } for the fields many blocks have; a block's own entry wins over it.
import settings from './explain/settings.json';
import blocksA from './explain/blocks-a.json';
import blocksB from './explain/blocks-b.json';
import shared from './explain/shared.json';
import { componentSlugs } from './slugs.mjs';

const own = { ...settings, ...blocksA, ...blocksB };
export const explain = (scope, id) => own[scope]?.[id] ?? (scope?.startsWith('sy_t_') ? undefined : shared[id]);

const files = import.meta.glob('../assets/previews/opt-*.webp', { eager: true });
const named = (name) => files[`../assets/previews/${name}.webp`]?.default;

// A block's field that works as a general setting does borrows that setting's pictures
const borrowed = {
  card_look: 'sy_card_style', listing_card_style: 'sy_card_style', card_bg: 'sy_card_bg',
  img_bg: 'product_image_bg', img_fit: 'block_image_fit', head_look: 'heading_align',
};

/** The picture of one value of a setting, and whether it was borrowed from another place (shown as an example). */
export function optionPicture(scope, field, value) {
  const v = String(value).replace('/', 'x');
  const slug = componentSlugs[scope];
  const exact = named(slug ? `opt-${slug}-${field.id}-${v}` : `opt-${field.id}-${v}`);
  if (exact) return { image: exact, example: false };
  let image;
  if (borrowed[field.id]) image = named(`opt-${borrowed[field.id]}-${v}`);
  else if (slug && /_bg$/.test(field.id) && ['default', 'surface', 'deep'].includes(v)) image = named(`opt-12-flash-sale-fs_bg-${v}`);
  return image ? { image, example: true } : null;
}
