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
  const iconDim =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20'
      : 'w-11 h-11 sm:w-12 sm:h-12';
  const titleSize =
    size === 'sm'
      ? 'text-sm sm:text-base'
      : size === 'lg'
      ? 'text-xl sm:text-2xl'
      : 'text-base sm:text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 sm:gap-3 select-none min-w-0 max-w-full">
      <div
        className={`${iconDim} relative flex-shrink-0 rounded-full bg-white p-0.5 shadow-md ring-2 ring-[#F59E0B]/80 overflow-hidden`}
      >
        <img
          src="/images/lcs-logo.png"
          alt="Lotus Convent School Logo"
          className="w-full h-full object-contain rounded-full"
        />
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
