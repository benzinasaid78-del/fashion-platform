export default function Loading() {
  return (
    <div className="mx-auto max-w-none px-4 pt-6 lg:px-8 xl:px-12" role="status" aria-label="Cargando">
      <div className="skeleton mb-8 h-10 w-56" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i}>
            <div className="skeleton aspect-[3/4]" />
            <div className="skeleton mt-3 h-3 w-3/4" />
            <div className="skeleton mt-2 h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
