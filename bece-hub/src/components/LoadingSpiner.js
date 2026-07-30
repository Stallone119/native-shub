export default function LoadingSpinner({ size = "md", fullScreen = false }) {
  const sizes = {
    sm: "w-5 h-5 border-2",
    md: "w-8 h-8 border-[3px]",
    lg: "w-12 h-12 border-4",
  };

  const spinner = (
    <div
      className={`${sizes[size]} rounded-full animate-spin`}
      style={{
        borderColor: "#e6ddc0",
        borderTopColor: "#006633",
      }}
      role="status"
      aria-label="Loading"
    />
  );

  if (!fullScreen) return spinner;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
      {spinner}
      <p className="text-sm font-semibold text-primary">Loading BECE Progress Hub…</p>
    </div>
  );
}