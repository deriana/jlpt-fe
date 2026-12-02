export function FujiArtBackdrop() {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none'
    >
      {/* Top-right Autumn Momiji (Japanese Maple) Canopy */}
      <svg
        viewBox='0 0 520 340'
        fill='none'
        className='absolute top-0 right-0 h-64 w-96 opacity-75 sm:h-80 sm:w-[480px] dark:opacity-45'
      >
        {/* Organic sumi-ink branches */}
        <path
          d='M530 16C456 54 392 92 324 114C276 129 234 128 196 118'
          stroke='#2A3E54'
          strokeWidth='2.8'
          strokeLinecap='round'
          className='dark:stroke-[#8FAAC5]'
        />
        <path
          d='M420 74C396 112 374 142 342 170'
          stroke='#2A3E54'
          strokeWidth='2'
          strokeLinecap='round'
          className='dark:stroke-[#8FAAC5]'
        />
        <path
          d='M330 114C308 140 292 158 266 174'
          stroke='#2A3E54'
          strokeWidth='1.6'
          strokeLinecap='round'
          className='dark:stroke-[#8FAAC5]'
        />
        <path
          d='M464 52C454 90 448 118 434 148'
          stroke='#2A3E54'
          strokeWidth='1.7'
          strokeLinecap='round'
          className='dark:stroke-[#8FAAC5]'
        />

        {/* Layered Momiji maple leaves in authentic crimson & persimmon tones */}
        <g transform='translate(468 48) rotate(-14) scale(1.25)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#8E1F1A'
          />
        </g>
        <g transform='translate(412 68) rotate(16) scale(1.15)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#C83244'
          />
        </g>
        <g transform='translate(362 96) rotate(-22) scale(1.05)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#F79476'
          />
        </g>
        <g transform='translate(440 132) rotate(24) scale(0.95)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#C83244'
          />
        </g>
        <g transform='translate(342 164) rotate(12) scale(0.9)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#8E1F1A'
          />
        </g>
        <g transform='translate(278 122) rotate(-18) scale(0.85)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#C83244'
          />
        </g>
        <g transform='translate(216 118) rotate(28) scale(0.7)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#F79476'
          />
        </g>
        <g transform='translate(262 174) rotate(-25) scale(0.72)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#8E1F1A'
          />
        </g>

        {/* Drifting autumn leaves */}
        <g transform='translate(148 188) rotate(36) scale(0.55)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#F79476'
          />
        </g>
        <g transform='translate(238 242) rotate(-32) scale(0.5)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#C83244'
          />
        </g>
        <g transform='translate(384 226) rotate(44) scale(0.46)'>
          <path
            d='M0 -18L4 -6L16 -10L8 0L17 8L5 7L4 17L0 8L-4 17L-5 7L-17 8L-8 0L-16 -10L-4 -6Z'
            fill='#8E1F1A'
          />
        </g>
      </svg>

      {/* Panoramic Ukiyo-e Mount Fuji, Persimmon Sun, Kasumi Clouds & Torii Gate */}
      <svg
        viewBox='0 0 1440 540'
        preserveAspectRatio='xMaxYMax slice'
        fill='none'
        className='absolute inset-x-0 bottom-0 h-[380px] w-full opacity-65 sm:h-[500px] dark:opacity-38'
      >
        <defs>
          <linearGradient id='fujiBody' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='#2A3E54' />
            <stop offset='52%' stopColor='#38506B' />
            <stop offset='100%' stopColor='#8FAAC5' stopOpacity='0.78' />
          </linearGradient>
          <linearGradient id='fujiShadow' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0%' stopColor='#1D2D3E' stopOpacity='0.48' />
            <stop offset='100%' stopColor='#38506B' stopOpacity='0' />
          </linearGradient>
          <linearGradient id='fujiSunWarm' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='#F79476' />
            <stop offset='100%' stopColor='#C83244' />
          </linearGradient>
          <linearGradient id='kawaguchiko' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='#8FAAC5' stopOpacity='0.52' />
            <stop offset='100%' stopColor='#38506B' stopOpacity='0.72' />
          </linearGradient>
        </defs>

        {/* Warm Persimmon Sun glowing behind Mount Fuji */}
        <circle
          cx='1135'
          cy='172'
          r='84'
          fill='url(#fujiSunWarm)'
          opacity='0.82'
        />

        {/* Far Distant Mountain Range */}
        <path
          d='M0 430C155 378 300 388 455 416C595 440 720 402 860 392L1440 426V540H0V430Z'
          fill='#8FAAC5'
          opacity='0.36'
          className='dark:fill-[#38506B] dark:opacity-50'
        />

        {/* Iconic Mount Fuji Silhouette */}
        <path
          d='M470 462C635 412 765 304 868 172C886 149 912 140 940 140C968 140 994 149 1012 172C1116 305 1248 412 1425 462H470Z'
          fill='url(#fujiBody)'
        />

        {/* Woodblock Left-Slope Shading */}
        <path
          d='M940 140C912 140 886 149 868 172C765 304 635 412 470 462H925L940 140Z'
          fill='url(#fujiShadow)'
        />

        {/* Crisp Woodblock Snow Cap (Yuki-geshiki) */}
        <path
          d='M868 172C886 149 912 140 940 140C968 140 994 149 1012 172C1036 202 1064 234 1094 260L1048 242L1016 274L982 238L940 278L898 238L862 272L832 244L786 260C816 234 844 202 868 172Z'
          fill='#FFFFFF'
          className='dark:fill-[#DCE6F0]'
        />
        {/* Delicate Snow-Cap Ridge Accent */}
        <path
          d='M868 172C886 149 912 140 940 140C968 140 994 149 1012 172'
          stroke='#CBD6E2'
          strokeWidth='2'
          strokeLinecap='round'
        />

        {/* Traditional Japanese Kasumi (Mist Cloud Bands) */}
        <rect
          x='640'
          y='324'
          width='275'
          height='18'
          rx='9'
          fill='#FFFFFF'
          opacity='0.78'
          className='dark:fill-[#CBD6E2] dark:opacity-26'
        />
        <rect
          x='1035'
          y='238'
          width='230'
          height='16'
          rx='8'
          fill='#FFFFFF'
          opacity='0.72'
          className='dark:fill-[#CBD6E2] dark:opacity-24'
        />
        <rect
          x='1135'
          y='342'
          width='265'
          height='16'
          rx='8'
          fill='#FFFFFF'
          opacity='0.64'
          className='dark:fill-[#CBD6E2] dark:opacity-22'
        />

        {/* Lake Kawaguchiko Shoreline + Subtle Torii Gate Silhouette on Right Bank */}
        <path
          d='M1190 456C1255 438 1345 432 1440 440V466H1190V456Z'
          fill='#2A3E54'
          opacity='0.78'
        />
        <g transform='translate(1284 402)' opacity='0.88'>
          {/* Torii top lintel (Kasagi) */}
          <path
            d='M0 8C16 12 44 12 60 8L57 14C43 17 17 17 3 14Z'
            fill='#8E1F1A'
          />
          {/* Torii secondary beam (Nuki) */}
          <rect x='7' y='20' width='46' height='4' rx='1' fill='#C83244' />
          {/* Torii pillars */}
          <rect x='14' y='13' width='5' height='38' fill='#8E1F1A' />
          <rect x='41' y='13' width='5' height='38' fill='#8E1F1A' />
        </g>

        {/* Lake Kawaguchiko Water Plane & Reflection Ripples */}
        <rect x='0' y='460' width='1440' height='80' fill='url(#kawaguchiko)' />
        <path
          d='M760 482H1120M825 500H1065M880 518H1010'
          stroke='#FFFFFF'
          strokeOpacity='0.68'
          strokeWidth='2.2'
          strokeLinecap='round'
          className='dark:stroke-[#CBD6E2] dark:stroke-opacity-35'
        />
        <path
          d='M140 486H350M195 504H310'
          stroke='#FFFFFF'
          strokeOpacity='0.48'
          strokeWidth='1.8'
          strokeLinecap='round'
        />
      </svg>
    </div>
  )
}
