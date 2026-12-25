type SavedMessage = {
  /** The status that the number in the menu knows. */
  countedStatus: unknown;
  isInDrawer: boolean;
  isUnsaved: boolean;
  savedStatus: unknown;
};

/** Whether the menu has to count the waiting messages again. A refresh drops what a form holds and has not saved. */
export const shouldCountAgain = ({ countedStatus, isInDrawer, isUnsaved, savedStatus }: SavedMessage) => (
  !isInDrawer && !isUnsaved && savedStatus !== countedStatus
);
