interface SchoolLogoProps {
  size?: 'sm' | 'md' | 'lg';
  lightText?: boolean;
  showSubtext?: boolean;
}

export function SchoolLogo({
  size = 'md',
  lightText = false,
  showSubtext = true,
}: SchoolLogoProps) {
  const iconDim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-10 h-10 sm:w-11 sm:h-11';
  const titleSize = size === 'sm' ? 'text-sm sm:text-base' : size === 'lg' ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 sm:gap-3 select-none min-w-0 max-w-full">
      <div
        className={`${iconDim} relative flex-shrink-0 rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0F2152] p-1.5 shadow-md ring-2 ring-[#F59E0B]/70`}
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          {/* Shield / Crest backdrop */}
          <path
            d="M32 4L56 14V31C56 46.5 45.5 56.5 32 60C18.5 56.5 8 46.5 8 31V14L32 4Z"
            fill="#0F2152"
            stroke="#F59E0B"
            strokeWidth="2.5"
          />
          {/* Blooming Lotus Petals */}
          <path
            d="M32 14C36 20 38 26 32 34C26 26 28 20 32 14Z"
            fill="#F59E0B"
          />
          <path
            d="M21 20C27 22 30 28 29 35C22 32 19 26 21 20Z"
            fill="#E11D48"
            fillOpacity="0.92"
          />
          <path
            d="M43 20C37 22 34 28 35 35C42 32 45 26 43 20Z"
            fill="#E11D48"
            fillOpacity="0.92"
          />
          <path
            d="M15 29C22 29 26 33 27 38C20 38 15 35 15 29Z"
            fill="#FBBF24"
          />
          <path
            d="M49 29C42 29 38 33 37 38C44 38 49 35 49 29Z"
            fill="#FBBF24"
          />
          {/* Open Book Base */}
          <path
            d="M19 42C24 40 28 41 32 44C36 41 40 40 45 42V48C40 46 36 47 32 50C28 47 24 46 19 48V42Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
      <div className="leading-tight min-w-0">
        <div
          className={`font-serif font-bold tracking-tight truncate ${titleSize} ${
            lightText ? 'text-white' : 'text-[#1E3A8A]'
          }`}
        >
          Lotus Convent School
        </div>
        {showSubtext && (
          <div
            className={`text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase truncate ${
              lightText ? 'text-amber-300' : 'text-amber-600'
            }`}
          >
            Bambawar, Greater Noida
          </div>
        )}
      </div>
    </div>
  );
}
