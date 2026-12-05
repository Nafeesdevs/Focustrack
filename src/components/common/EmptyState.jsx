export default function EmptyState({ title, icon: Icon, children, action }) {
  return (
    <div className="empty">
      {Icon ? (
        <span className="empty-icon" aria-hidden="true">
          <Icon size={20} strokeWidth={1.8} />
        </span>
      ) : null}
      <strong>{title}</strong>
      {children ? <p>{children}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}
