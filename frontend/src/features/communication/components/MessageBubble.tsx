export function MessageBubble({
  author,
  text,
  own = false,
  time,
}: {
  author: string;
  text: string;
  own?: boolean;
  time: string;
}) {
  return (
    <div className={`message-row ${own ? "message-own" : ""}`}>
      <span className="message-avatar">{author.slice(0, 2).toUpperCase()}</span>
      <div>
        <span className="message-author">{author}</span>
        <div className="message-bubble">{text}</div>
        <small>{time}</small>
      </div>
    </div>
  );
}
