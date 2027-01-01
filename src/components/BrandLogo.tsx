export function BrandLogo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22 2L4 9.5V22.5C4 34.4 11.7 42.6 22 46C32.3 42.6 40 34.4 40 22.5V9.5L22 2Z"
        fill="#0F4C5C"
        className="dark:fill-[#0F4C5C]"
      />
      <path
        d="M22 5.4L7.2 11.6V22.5C7.2 32.5 13.6 39.4 22 42.5C30.4 39.4 36.8 32.5 36.8 22.5V11.6L22 5.4Z"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <text
        x="22"
        y="27"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11.5"
        fontWeight="800"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="0.5"
      >
        CHT
      </text>
      <path
        d="M15.5 33.5L20 37L28.5 30.5"
        stroke="#6EE7B7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
