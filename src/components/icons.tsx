const paths = {
  cart: "M3 4h2.2l2 11h10.6L20 7H6M9 19.5h.01M16.5 19.5h.01",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
  user: "M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5ZM5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5",
  heart: "M12 20S4 15.4 4 9.5A4.3 4.3 0 0 1 12 7.3A4.3 4.3 0 0 1 20 9.5C20 15.4 12 20 12 20Z",
  menu: "M4 7h16M4 12h16M4 17h10",
  close: "M6 6l12 12M18 6 6 18",
  star: "M12 4l2.4 5.1 5.6.7-4.1 3.9 1.1 5.500L12 16.500l-5 2.700 1.100-5.500L4 9.800l5.600-.700L12 4Z",
};

export function Icon({ name, className = "size-6", filled = false }: { name: keyof typeof paths; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
