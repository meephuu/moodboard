/**
 * Counts open nested floating layers (e.g. a color picker inside a popover) so the
 * parent popover lets the inner one handle Esc first. A counter rather than a DOM
 * query, because a closing layer stays in the DOM while its exit animation runs.
 */
let open = 0;
export const floatingLayers = {
  push: () => void open++,
  pop: () => void (open = Math.max(0, open - 1)),
  get anyOpen() {
    return open > 0;
  },
};
