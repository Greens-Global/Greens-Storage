// Locations and storage types with their photos ready to print: each file name from
// src/data becomes { src, large, thumb, width, height, srcset, ... }, resized and
// converted to WebP by Astro when the site is built.
//
//   src, width, height  the file as supplied
//   large               up to 1024 px wide (largeWidth x largeHeight): the address a
//                       picture's src takes when it also has a srcset
//   thumb               up to 300 px wide (thumbWidth x thumbHeight): small pictures in
//                       lists and menus
//   srcset              every size made, as "address 320w, address 640w, ...". Print it
//                       with a sizes attribute saying how wide the picture is drawn, and
//                       the browser fetches the smallest file that is still sharp
//
// Only pages (.astro files) should import this: it needs Astro's image pipeline, so it
// cannot run in the browser or in unit tests. Components receive the result as props.
import { getImage } from 'astro:assets'
import placeholderImage from '../assets/placeholder-facility.svg'
import { locations, storageTypes } from './site.js'

const THUMB_WIDTH = 300
const LARGE_WIDTH = 1024
// Widths offered in srcset. A photo is never enlarged: only the steps narrower than the
// file are made, and the file's own width is always the last entry.
const SRCSET_WIDTHS = [320, 480, 640, 800, 1024, 1280, 1600]
// A step this close to the full width would be the same picture twice (480 beside a
// 500 px photo), so it is left out.
const NEAR_FULL_WIDTH = 0.85

const photoFiles = import.meta.glob('../assets/photos/*.{webp,jpg,jpeg,png}', { eager: true, import: 'default' })

const placeholder = {
  src: placeholderImage.src,
  large: placeholderImage.src,
  thumb: placeholderImage.src,
  width: placeholderImage.width,
  height: placeholderImage.height,
  largeWidth: placeholderImage.width,
  largeHeight: placeholderImage.height,
  thumbWidth: placeholderImage.width,
  thumbHeight: placeholderImage.height,
  // One vector file is sharp at every size.
  srcset: undefined,
}

async function photo(fileName) {
  const image = photoFiles[`../assets/photos/${fileName}`]
  if (!image) throw new Error(`Photo "${fileName}" is listed in src/data but is not in src/assets/photos.`)
  // One resized copy: its address and its real size, never wider than the file.
  const sized = async (wanted) => {
    const width = Math.min(wanted, image.width)
    const { src } = await getImage({ src: image, width, format: 'webp' })
    return { src, width, height: Math.round((image.height * width) / image.width) }
  }
  // The full-size address is the file as supplied: re-encoding an already compressed
  // photo at the same size only made it bigger. A JPEG or PNG is still converted.
  const full = image.format === 'webp' ? { src: image.src, width: image.width, height: image.height } : await sized(image.width)
  const steps = SRCSET_WIDTHS.filter((width) => width <= image.width * NEAR_FULL_WIDTH)
  const [large, thumb, ...smaller] = await Promise.all([sized(LARGE_WIDTH), sized(THUMB_WIDTH), ...steps.map(sized)])
  return {
    src: image.src,
    large: large.src,
    thumb: thumb.src,
    width: image.width,
    height: image.height,
    largeWidth: large.width,
    largeHeight: large.height,
    thumbWidth: thumb.width,
    thumbHeight: thumb.height,
    srcset: [...smaller, full].map((size) => `${size.src} ${size.width}w`).join(', '),
  }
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

// One photo from src/assets/photos by file name, for a page that shows a picture which
// is not tied to a location or storage type (the About page's title band).
export const sitePhoto = (fileName) => photo(fileName)

let loading
// Resolved once per build and shared by every page.
export function getContent() {
  loading ??= load()
  return loading
}
