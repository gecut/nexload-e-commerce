type SavedMessage = {
  /** The status that the number in the menu knows. */
  countedStatus: unknown;
  isInDrawer: boolean;
  /** Whether somebody has typed since the save. */
  isModified: boolean;
  savedStatus: unknown;
};

/** Whether the menu has to count the waiting messages again. A refresh drops what a form holds and has not saved. */
export const shouldCountAgain = ({ countedStatus, isInDrawer, isModified, savedStatus }: SavedMessage) => (
  !isInDrawer && !isModified && savedStatus !== countedStatus
);
