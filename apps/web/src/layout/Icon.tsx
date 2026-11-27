interface IconProps {
  name: 'menu' | 'store' | 'list' | 'visit' | 'settings' | 'users' | 'logout';
}

const paths: Record<IconProps['name'], string> = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  store: 'M3 4h18v13H3zM8 21h8M12 17v4',
  list: 'M6 3h9l4 4v14H6zM15 3v5h4',
  visit: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  settings: 'M3 4h18v13H3zM8 21h8M12 17v4',
  users: 'M9 3v6H4v12h16V9h-5V3zM9 9h6',
  logout: 'M12 2v10M7 5a8 8 0 1 0 10 0',
};

export function Icon({ name }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="icon"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
