/** Фирменные «волны эха». Чисто декоративный элемент. */
export function EchoRings({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none aspect-square ${className}`}>
      <div className="relative size-full">
        <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,#bf5af255,#5e5ce622_55%,transparent_72%)] blur-2xl" />
        {[100, 78, 56, 34].map((size) => (
          <div
            key={size}
            className="absolute top-1/2 left-1/2 -translate-1/2"
            style={{ width: `${size}%`, height: `${size}%` }}
          >
            <div className="size-full rounded-full border border-[#8f6bf0]/20" />
          </div>
        ))}
        {[0, 2, 4].map((delay) => (
          <div
            key={delay}
            className="absolute inset-0 animate-echo rounded-full border border-[#bf5af2]/45 opacity-0"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </div>
    </div>
  );
}
