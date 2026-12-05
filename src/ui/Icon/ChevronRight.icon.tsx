/** A disclosure chevron: points right when closed; turn it 90° when open. */
export const ChevronRightIcon = (props: React.ComponentProps<'svg'>) => {
  return (
    <svg
      width="8"
      height="12"
      viewBox="0 0 8 12"
      fill="none"
      stroke="currentcolor"
      strokeWidth="1.5"
      {...props}
    >
      <path d="M2 1.5L6.5 6L2 10.5" />
    </svg>
  );
};
