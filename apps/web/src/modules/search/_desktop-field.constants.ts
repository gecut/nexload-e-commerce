// The look of the desktop search field, shared by the live field and by the plain one that stands in until it is loaded.

// Flat, like the account button beside it: a soft fill, no edge and no focus halo, in every state. The
// fill is the boundary (surface-secondary on the white bar, white over the blue home hero), so
// focus changes nothing around the field: the caret, the widening and the panel show it. The `!`
// beats HeroUI's own hover and focus-within rules, which draw the field edge and a 2px halo.
// Same tone as the account button beside it: surface-secondary on the white bar; over the blue hero
// a faint glass (white at 10% over a blur), so the field still separates from the ground.
export const desktopFieldGroupClassName =
  "header-search__field pointer-events-auto h-control! w-full rounded-soft border-0! [box-shadow:none]! bg-surface-secondary! group-data-[on-hero=true]/header:bg-white/10! group-data-[on-hero=true]/header:backdrop-blur-md";

export const desktopFieldInputClassName =
  "header-search__shift type-body placeholder:text-muted group-data-[on-hero=true]/header:text-accent-foreground group-data-[on-hero=true]/header:placeholder:text-accent-foreground h-full min-w-0 px-3 group-data-[on-hero=true]/header:placeholder:opacity-75";

export const desktopFieldIconClassName =
  "header-search__shift text-muted group-data-[on-hero=true]/header:text-accent-foreground ms-4 size-5 shrink-0 group-data-[on-hero=true]/header:opacity-80";
