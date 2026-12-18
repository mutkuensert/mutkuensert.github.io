# mutkuensert.github.io

Run `bundle exec jekyll serve` and open [Photography](http://localhost:4000/photography/).

## Adding photographs

Edit [`_data/photography.yml`](_data/photography.yml). Collections, sets and photos
appear in file order. Add a photo under an existing set's `photos` list.

```yaml
          - image: "assets/image/2026_alanya_koru/DSC_5773S.JPG"
            alt: "Rocky coastline below the mountains at Koru Plajı"
```

Only `image` is required. Use `alt` for an accessible description, `title` and
`description` for the full-screen caption, and `preview` for an optional smaller
image in the gallery. Set titles and photo descriptions may contain trusted HTML
links. The viewer always opens the original image.

To generate entries for a group of files, run
`./gallery_creator.sh assets/image/2026_alanya_koru/*`. Copy its output below
`photos:` and arrange the entries as desired. The script only prints YAML.

For a new year, add its slug, title and URL to `pages` in the YAML. Copy an
existing `pages/photography-*.markdown` and set its `photography_page` and
`permalink` to the new slug and URL. Use the same slug for each collection's
`page`.

## Reusing the viewer

[`assets/photo-gallery.js`](assets/photo-gallery.js) is a dependency-free ES
module. Jekyll loads it and [its stylesheet](assets/photo-gallery.css) on
pages containing `data-photo-gallery`. Each container defines a separate
sequence. Without JavaScript, the links open the originals directly.

```html
<div data-photo-gallery>
  <figure>
    <a data-photo href="/assets/image/2026_alanya_koru/DSC_5773S.JPG">
      <img src="/assets/image/2026_alanya_koru/DSC_5773S.JPG" alt="Rocky coastline at Koru Plajı">
    </a>
    <figcaption data-caption>Koru Plajı, Alanya</figcaption>
  </figure>
</div>
```

For manual initialization, omit `data-photo-gallery`, load the stylesheet,
and import `PhotoGallery` from the module. Pass a container with linked images
to `new PhotoGallery(container, { interval: 5000 })`. The interval is in
milliseconds. Use `open(index, autoplay)` with a zero-based index, `close()`
to dismiss the viewer, and `destroy()` to remove it.
