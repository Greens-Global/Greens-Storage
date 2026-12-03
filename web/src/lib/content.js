// Locations and storage types with their photos ready to print: each file name from
// src/data becomes { src, large, thumb, width, height }, resized and converted to WebP
// by Astro when the site is built.
//
// Only pages (.astro files) should import this: it needs Astro's image pipeline, so it
// cannot run in the browser or in unit tests. Components receive the result as props.
import { getImage } from 'astro:assets'
import placeholderImage from '../assets/placeholder-facility.svg'
import { locations, storageTypes } from './site.js'

const THUMB_WIDTH = 300
const LARGE_WIDTH = 1024

const photoFiles = import.meta.glob('../assets/photos/*.{webp,jpg,jpeg,png}', { eager: true, import: 'default' })

const placeholder = {
  src: placeholderImage.src,
  large: placeholderImage.src,
  thumb: placeholderImage.src,
  width: placeholderImage.width,
  height: placeholderImage.height,
}

async function photo(fileName) {
  const image = photoFiles[`../assets/photos/${fileName}`]
  if (!image) throw new Error(`Photo "${fileName}" is listed in src/data but is not in src/assets/photos.`)
  const sized = async (width) => (await getImage({ src: image, width: Math.min(width, image.width), format: 'webp' })).src
  // The full-size address is the file as supplied: re-encoding an already compressed
  // photo at the same size only made it bigger.
  const [large, thumb] = await Promise.all([sized(LARGE_WIDTH), sized(THUMB_WIDTH)])
  return { src: image.src, large, thumb, width: image.width, height: image.height }
}

async function load() {
  const withPhotos = await Promise.all(
    locations.map(async (l) => {
      const hasPhotos = l.photos.length > 0
      const photos = hasPhotos ? await Promise.all(l.photos.map(photo)) : [placeholder]
      const hero = l.hero ? await photo(l.hero) : hasPhotos ? photos[0] : null
      return { ...l, photos, hero }
    }),
  )
  const types = await Promise.all(storageTypes.map(async (t) => ({ ...t, photo: t.photo ? await photo(t.photo) : null })))
  return { locations: withPhotos, storageTypes: types }
}

let loading
// Resolved once per build and shared by every page.
export function getContent() {
  loading ??= load()
  return loading
}
