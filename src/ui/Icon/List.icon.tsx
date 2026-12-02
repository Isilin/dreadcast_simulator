export const ListIcon = (props: React.ComponentProps<'svg'>) => {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <rect x="2.5" y="3" width="3" height="3" rx="0.5" />
      <rect x="2.5" y="10" width="3" height="3" rx="0.5" />
      <path d="M8 4.5h5.5M8 11.5h5.5" />
    </svg>
  );
};
