/**
 * Whether the next frame has to be drawn. The journey draws while the page
 * scrolls or something still swings, and rests otherwise; whoever changes
 * something in between, such as a pointer on a slider, asks for a frame.
 */
export const frame = { isDue: true };

export const requestDraw = () => {
  frame.isDue = true;
};
