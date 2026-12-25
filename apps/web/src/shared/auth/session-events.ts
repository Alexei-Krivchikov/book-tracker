const sender = crypto.randomUUID();

function openReaderSessionChannel() {
  if (typeof BroadcastChannel === "function") return new BroadcastChannel("book-tracker-session");
  return null;
}

export function notifyReaderSessionChanged() {
  const channel = openReaderSessionChannel();
  channel?.postMessage(sender);
  channel?.close();
}

export function listenForReaderSessionChanges(onChange: () => void) {
  const channel = openReaderSessionChannel();
  if (!channel) return;

  channel.onmessage = ({ data }) => {
    if (data !== sender) onChange();
  };
  return () => channel.close();
}
