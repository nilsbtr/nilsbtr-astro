/** Sent on the window when people have changed who they are, so the header can follow. */
const ACCOUNT_EVENT = "account-change";

export const announceAccountChange = () => window.dispatchEvent(new Event(ACCOUNT_EVENT));
export const onAccountChange = (listener: () => void) =>
  window.addEventListener(ACCOUNT_EVENT, listener);
