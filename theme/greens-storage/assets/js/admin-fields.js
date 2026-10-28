// Photo pickers on the location edit screen: choose from the media library,
// drag to reorder, × to remove. The hidden input holds attachment IDs in order.
jQuery(function ($) {
  $('.gs-media').each(function () {
    const box = $(this)
    const input = box.find('input[type=hidden]')
    const list = box.find('.gs-media-list')
    const multiple = box.data('multiple') === 1
    let frame = null

    const sync = () => input.val(list.children().map((_, li) => $(li).data('id')).get().join(','))
    const item = (a) => {
      const src = a.sizes?.thumbnail?.url || a.url
      return $('<li>')
        .attr('data-id', a.id)
        .append($('<img>').attr({ src, alt: '' }), '<button type="button" class="gs-media-remove" aria-label="Remove">×</button>')
    }

    list.sortable({ update: sync })
    list.on('click', '.gs-media-remove', function () {
      $(this).closest('li').remove()
      sync()
    })

    box.find('.gs-media-add').on('click', () => {
      frame ||= wp.media({ title: multiple ? 'Add photos' : 'Choose photo', multiple: multiple ? 'add' : false, library: { type: 'image' } })
      frame.off('select').on('select', () => {
        const picked = frame.state().get('selection').toJSON()
        if (!multiple) list.empty()
        const have = new Set(list.children().map((_, li) => String($(li).data('id'))).get())
        picked.filter((a) => !have.has(String(a.id))).forEach((a) => list.append(item(a)))
        sync()
      })
      frame.open()
    })
  })
})
