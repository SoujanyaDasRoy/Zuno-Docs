/** One field for the whole app. The browser may clear away a field that nothing holds on to while its window is still open. Then the files never arrive. */
let field: HTMLInputElement | undefined;

/** Opens the computer's own window to pick files. */
export function choose(then: (files: File[]) => void, { accept = '', one = false } = {}) {
  const input = (field ??= document.createElement('input'));
  input.type = 'file';
  input.accept = accept;
  input.multiple = !one;
  // Otherwise the same file, picked once more, would count as no change.
  input.value = '';
  input.onchange = () => then([...input.files!]);
  input.click();
}
