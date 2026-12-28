/** What the mobile filter bar hands to the sheet it opened. */
export type CatalogDrawerProps = {
  close: () => void;
  /** Called when the sheet has finished opening or closing. */
  finish: (open: boolean) => void;
  open: boolean;
};
