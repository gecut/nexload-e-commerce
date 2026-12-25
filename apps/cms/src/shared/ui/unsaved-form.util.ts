type FormSave = {
  /** What Payload says: false as soon as an answer arrives, also when the answer refuses the save. */
  isModified: boolean;
  /** Payload keeps a form submitted after a refusal, until a save works. */
  isSubmitted: boolean;
};

/** Whether the form holds text that is not stored. */
export const isFormUnsaved = ({ isModified, isSubmitted }: FormSave) => isModified || isSubmitted;
