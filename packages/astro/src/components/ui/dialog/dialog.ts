/**
 * Opens the dialog, then marks it `data-open` after a forced style flush so its
 * transition starts from the closed styles. Toggling an attribute works in every
 * browser, unlike `@starting-style`, which Safari skips on some opens.
 */
export function openDialog(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  dialog.showModal();
  dialog.getBoundingClientRect();
  dialog.setAttribute("data-open", "");
}

/** Plays the closing transition, then closes the dialog. Closes at once when nothing animates. */
export function closeDialog(dialog: HTMLDialogElement) {
  if (!dialog.open || !dialog.hasAttribute("data-open")) return;
  dialog.removeAttribute("data-open");
  dialog.getBoundingClientRect();
  const done = () => {
    if (!dialog.hasAttribute("data-open")) dialog.close();
  };
  Promise.all(dialog.getAnimations().map((animation) => animation.finished)).then(done, done);
}
