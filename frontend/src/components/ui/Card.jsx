function Card({ as: Element = "section", className = "", children, ...props }) {
  return (
    <Element
      className={`rounded-xl border border-border bg-surface shadow-soft ${className}`}
      {...props}
    >
      {children}
    </Element>
  );
}

export default Card;
