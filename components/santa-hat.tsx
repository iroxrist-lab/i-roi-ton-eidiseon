/**
 * A small Santa hat on the corner of the logo's speech bubble, for the holidays. It only shows when
 * <html> has the "xmas" class (Dec 1 – Jan 6, set before paint in app/layout.tsx).
 */
export function SantaHat() {
  return (
    <svg
      viewBox="0 0 32 26"
      aria-hidden
      className="santa-hat pointer-events-none absolute top-[-2%] left-[1%] w-[52%] origin-[50%_88%] -scale-x-100 -rotate-[20deg]"
    >
      <path d="M4 20.5C6 10.5 12 3.5 19.5 3.5c5 0 8 3.5 9 8.5l-4-.8c-2-2-4.2-2-5 .3l6 9Z" fill="#e0185f" />
      <path d="M8.5 9.5c2.5-3 6-4.6 10-4.6" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M1.8 19.6Q15 15.8 28.4 19.6V24Q15 20.4 1.8 24Z" fill="#fff" stroke="#e6e1ee" strokeWidth=".7" strokeLinejoin="round" />
      <circle cx="27.6" cy="12.6" r="3.1" fill="#fff" stroke="#e6e1ee" strokeWidth=".7" />
    </svg>
  );
}
